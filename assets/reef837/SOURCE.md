# assets/reef837: the reef rock's texture (board 837 v3c, Trunks, Nov 26 2026)

SOURCE: **Rock059** by ambientCG, https://ambientcg.com/view?id=Rock059, licence **CC0 1.0** (Public Domain; read on the asset's own page Nov 26 2026: "All assets are released under the Creative Commons CC0 license, making them free to use without attribution - even in commercial circumstances"; https://docs.ambientcg.com/license). Downloaded Nov 26 2026 as `Rock059_1K-JPG.zip` (7,882,552 bytes) with Marth's yes, Nov 26 2026: "yes u may download". No credit is required; it is given.

`rock059-512.jpg` (512 x 512, 42 KB) is made from three of its 1K maps by `ffmpeg`, one map a channel, all as grey:
- **R** the Color map's brightness (the rock's own light and dark)
- **G** the Displacement map (its height: the coral shader bumps the surface by it)
- **B** the AmbientOcclusion map (its crevices)

The game does not load this file: `tools/blender/bake-reef.js` packs it into `reef837-models.js` as a data URI (the pack rides file:// and the offline worker, as the models do), and `reef837.js` samples it triplanar on the coral's rock.
