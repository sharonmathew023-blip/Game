# Dead Zone assets

## Characters

[Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html) by Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The two character files adapt Zombie Basic and Zombie Chubby. They use a simplified 15-joint skin, revised proportions and vertex colours. Walkers and runners share the first mesh. Tanks use the second.

The walk and run clips are retargeted from [DeepMimic motion data](https://github.com/xbpeng/DeepMimic/tree/master/data/motions) by Xue Bin Peng. See the [MIT license](DeepMimic-LICENSE.txt). The clips use in-place locomotion with the original timing intervals, converted joint axes and vertical root movement. The game adjusts playback speed, overlays reaching and blends into a crawl.

Both files contain standard glTF 2.0 binary data compressed with gzip. Decompress before opening in a model editor.

## Surfaces

Both diffuse maps come from [Poly Haven](https://polyhaven.com/license) under CC0. The game uses resized WebP copies and adds procedural relief, wetness and weathering in the material shader.

- [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel, 768 × 768
- [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007) by Charlotte Baglioni, Dario Barresi and Rico Cilliers, 512 × 512
