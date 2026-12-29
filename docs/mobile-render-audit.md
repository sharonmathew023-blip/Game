# Mobile rendering audit

Baseline: main at `1ba02ad` (dz43). The game is a static site with bundled Three.js r160.

## Repository and findings

| System | Files | Finding |
| --- | --- | --- |
| Startup, menu, HUD | `index.html`, `street/main.js`, `street/name-entry.js`, `street/controls.js` | Startup builds the world, loads the two optional GLBs, creates the horde, renders a first frame and enables Start. The old name field depended on a keydown handler without a native submit form. |
| Geometry, world, props | `geometry.js`, `kerala.js`, `open-world.js`, `dressing.js`, `blocks.js`, `traffic.js`, `lod.js` | Batched vertex-painted meshes and instanced trees are generated locally. Each sector retains base structures and simplified distant trees. Walls, cars, trees and actors share the same world material. |
| Characters, opening | `models.js`, `infected.js`, `opening.js`, `body.js`, `ragdolls.js` | Compressed GLBs are same-origin and procedural infected provide a fallback. The dog, bus rider and cutscene props are generated in code, so a missing GLB cannot explain all models vanishing. |
| Graphics | `renderer.js`, `shaders.js`, `textures.js`, `storm.js`, `effects.js`, `quality.js`, `scene-check.js` | Custom surface, sky, rain, particles, fog, blur and film grade are separate programs. Scene-graph counts do not prove any pixels were drawn. |
| Gameplay | `navigation.js`, `spawns.js`, `hits.js`, `ballistics.js`, `weapon.js`, `guns.js`, `upgrades.js`, `waves.js`, `levels.js`, `map.js`, `hints.js` | The current story mode uses connected sectors, fixed encounters, collision/navigation, map and hints. Older combat/level helpers remain in the repository. This patch leaves gameplay and the story unchanged. |
| Save and audio | `settings.js`, `progress.js`, `meta.js`, `audio.js`, `cloud.js`, `firebase-config.js`, `firestore.rules` | Story checkpoint, map fog, preferences and legacy progress live locally. Firebase is optional and disabled in this checkout. Audio has bundled samples and local fallbacks. |
| Offline and tests | `sw.js`, `manifest.webmanifest`, `tests/`, `.github/workflows/ci.yml` | The worker caches all gameplay modules, vendor code and optional assets. Previous tests checked scene visibility and shader source strings but did not test real shader linking or framebuffer pixels. Classic remains a separate legacy HTML page. |

## Reproduction and diagnosis

A fresh mobile Chromium context with touch, a throttled connection (3 Mbps down, 100 ms latency), and software ANGLE/WebGL 2 loaded the old build. Regular, instanced and skinned surface variants each linked **17 active fragment texture units**: 11 procedural textures, four shared noise/sky/weather textures and two shadow maps. The emulator provided 32 fragment units, so the old build rendered. WebGL 2 guarantees only 16. Drivers limited to 16 cannot link that surface program with both shadows, while separate sky/fog/overlay programs can still draw. This is a concrete compatibility defect, consistent with the phone report. The actual phone GPU and console were unavailable to inspect.

The old build also failed to start when WebGL 2 was unavailable. A subsequent real WebGL 1 run exposed Three r160's skinning chunk using GLSL ES 3-only `textureSize`, integer modulus and `texelFetch`. The new compatibility path samples float bone textures at texel centres using GLSL ES 1.00.

The baseline loaded its same-origin requests with no HTTP errors. The two compressed models are approximately 113 KiB and 87 KiB. Their paths and worker entries match the tracked filenames. Both road and wall WebP files existed, but their uniforms were already unused by the surface shader. The 64 by 180 metre world has nine 20-metre sectors. The bus stand test reported 89 visible meshes, 25 sector meshes, five live visible infected, ten visible tree instancing meshes and 53 collision meshes. Culling therefore cannot explain the total disappearance in that run.

The surface GLSL `mix` overloads are now type-consistent (the earlier mix fix was already on main). The new array has independent repeating texture layers and mips. Both postprocessing loops have fixed compile-time maximum iteration counts. Shadow coordinates are written only when their array indices exist.

## Fix and verification

The full WebGL 2 surface now uses **seven** fragment texture units with both shadows enabled. It retains the procedural surface textures and full effects. A direct shaded path preserves the actual model geometry, skinning, rain, torch and distance fog if the full shader fails to link, a framebuffer is incomplete, an initial GPU draw fails, or a context is restored. WebGL 1 requires float vertex textures, instancing and 32-bit indices. Fully unsupported GPUs still receive an explicit startup error.

The mobile name input is a native form with a Go keyboard hint. Start submits the same form. The Enter fallback ignores active composition and invokes the form submission; empty names show the inline message.

The browser regression checks active shader samplers, link and compile status, network failures, actual readback pixel changes for the cutscene, map and infected, both mobile entry methods, and forced shader failure recovery. A reported 16-unit budget is simulated in Chromium, while actual linked uniforms are inspected. The driver itself is software ANGLE and still has its native 32-unit limit. Real Android GPU and iPhone Safari confirmation remain necessary.

The service worker version and module URLs are bumped normally. The new worker removes only its own retired Dead Zone caches and leaves unrelated apps on the same origin alone. Saved progress is untouched.
