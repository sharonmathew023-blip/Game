# Dead Zone assets

## Characters

[Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html) by Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The two character files adapt Zombie Basic and Zombie Chubby. They use a simplified 15-joint skin, revised proportions and vertex colours. Walkers and runners share the first mesh. Tanks use the second.

The walk and run clips are retargeted from [DeepMimic motion data](https://github.com/xbpeng/DeepMimic/tree/master/data/motions) by Xue Bin Peng. See the [MIT license](DeepMimic-LICENSE.txt). The clips use in-place locomotion with the original timing intervals, converted joint axes and vertical root movement. The game adjusts playback speed, overlays reaching and blends into a crawl.

Both files contain standard glTF 2.0 binary data compressed with gzip. Decompress before opening in a model editor.

## Surfaces

All diffuse maps come from [Poly Haven](https://polyhaven.com/license) under CC0. The game uses resized WebP copies and adds procedural relief, wetness and weathering in the material shader.

- [Asphalt 04](https://polyhaven.com/a/asphalt_04) by Sergej Majboroda (photography) and Jenelle van Heerden (processing), 768 × 768, used for `assets/road.webp`
- [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008) by Charlotte Baglioni (photography) and Dario Barresi (processing), 512 × 512, used for `assets/wall.webp`
- Earlier maps were [Asphalt 02](https://polyhaven.com/a/asphalt_02) and [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007), also CC0 from Poly Haven.

## Sound

All sound files are CC0. They are trimmed to short clips and re-encoded as small mono Ogg Vorbis files for `assets/audio`.

- `shot-rifle.ogg`, `shot-shotgun.ogg`, `shot-sniper.ogg`: adapted from [Random gunfire SFX](https://opengameart.org/content/random-gunfire-sfx) by [iamoneabe](https://opengameart.org/users/iamoneabe), CC0. Variants use different pitch, filters and echo. The original synthetic shots remain as a fallback.
- `groan-1.ogg`, `groan-2.ogg`, `groan-3.ogg`: adapted from [Zomby sfx pack](https://opengameart.org/content/zomby-sfx-pack) by [saturn91](https://opengameart.org/users/saturn91), CC0. Files used: `01_zombey.mp3`, `03_zombey.mp3`, `04_zombey.mp3`. The original synthetic groans remain as a fallback.
- `explosion.ogg`: adapted from [Explosions](https://opengameart.org/content/explosions-4) by [EZduzziteh](https://opengameart.org/users/ezduzziteh), CC0, file `explosion3.ogg`.
- `frog-1.ogg`, `frog-2.ogg`: adapted from [Frog Croaks](https://opengameart.org/content/frog-croaks) by [EZduzziteh](https://opengameart.org/users/ezduzziteh), CC0. Files used: `croak_01_0.mp3`, `croak_03.mp3`. Trimmed to short mono clips. A synthetic frog call is not needed because these load with the game.
- `rain.ogg`: adapted from [Rain (loopable)](https://opengameart.org/content/rain-loopable) by [Ylmir](https://opengameart.org/users/ylmir), CC0. File used: `2.ogg`, trimmed to a 4 second mono loop. The synthetic rain bed remains as a fallback.
- Chenda drums on wave start are synthesized in `street/audio.js`. They use original code and no recording.
