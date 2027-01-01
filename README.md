# A walk through Cirigliano

A first-person 3D walk through a thousand years of Cirigliano, a hill village in southern Italy, from a Roman valley at dawn to the castle piazza at dusk. It runs in a phone or desktop browser, in English and Italian, and every story can be played aloud.

**Walk it:** [aguynamedpaul.com/play/cirigliano](https://aguynamedpaul.com/play/cirigliano/) · **How it was made:** [case study](https://aguynamedpaul.com/work/cirigliano/)

## Run it on your computer

There is nothing to build. From this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/play/cirigliano/. It needs an internet connection, because three.js and the fonts load from the web.

## What's here

- `play/cirigliano/`: the walk. `app.js` runs it, `land.js` shapes the hill, `build.js` builds the village, `green.js` grows the plants, and `flight.js` is the opening flight.
- `play/cirigliano/story.js` and `story.it.js`: the stories. `i18n.js` holds all the other wording.
- `play/cirigliano/audio/`: the narration clips.
- `narration/`: the script that makes the clips with ElevenLabs. It asks for your own API key and keeps it outside this folder.

## Versions

The version number and the list of changes are in [`play/cirigliano/changes.js`](play/cirigliano/changes.js). The start screen and the case study both read that file, so it is the only one to edit.

## Rights

**© 2026–2027 Paul Cirigliano. All rights reserved.** This covers the code, the design, the stories in both languages, the icons and the narration recordings. The code is public so you can read it and see how the walk was made. Please ask before you copy, change, republish or reuse any of it.

The items below belong to other people. They stay under their own licenses, and the notice above doesn't limit them.

## Credits

**Photographs**, resized or cropped:

| File in `play/cirigliano/a/` | Photo | License |
|---|---|---|
| `real_view.jpg`, `real_church.jpg` | [Veduta su Cirigliano](https://commons.wikimedia.org/wiki/File:Veduta_su_Cirigliano.jpg) by Giuseppe Cillis | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), which also covers these edited copies |
| `real_castle.jpg` | [Cirigliano, castello baronale](https://commons.wikimedia.org/wiki/File:Cirigliano,_castello_baronale.jpg) by Fuoco Fatuo | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

**Satellite pictures** (`fly0.webp` to `fly4.webp`), cropped, resized and recompressed: [Sentinel-2 cloudless](https://s2maps.eu) 2016 by [EOX IT Services GmbH](https://eox.at) (contains modified Copernicus Sentinel data 2016 & 2017), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

**Elevations** (`fly0h.png` to `fly4h.png`), cropped and resampled: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) by Mapzen. Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich.

**Materials and models**, all from [Poly Haven](https://polyhaven.com), [CC0](https://polyhaven.com/license), made smaller for the web:

- Materials: castle_wall_slates, white_plaster_rough_01 (Rob Tuytel); yellow_stone_wall (Sơn Nguyễn); rustic_stone_wall_02, clay_roof_tiles_02, rocky_trail (Amal Kumar); plaster_stone_wall_02, leafy_grass (Charlotte Baglioni); grassy_cobblestone (Dario Barresi, Charlotte Baglioni); rock_face_03 (Dario Barresi, Rico Cilliers); weathered_brown_planks (Dimitrios Savva, Rico Cilliers)
- Trees and plants: island_tree_02, the `oak` files (Rob Tuytel, Rico Cilliers); tree_small_02, the `ash` files (Rico Cilliers); fern_02 (Rob Tuytel, Rico Cilliers); potted_plant_02 (Rico Cilliers)
- Objects: namaqualand_boulder_05 (Jenelle van Heerden, Dario Barresi); rock_moss_set_01 (Kless Gyzen); wooden_lantern_01, wine_barrel_01, wooden_bucket_01, antique_ceramic_vase_01 (James Ray Cock); street_lamp_02 (Josh Dean); vintage_suitcase (Maximilian Schuster); painted_wooden_chair_01, wicker_basket_01 (Kuutti Siitonen); wooden_table_02 (Serhii Khromov); planter_pot_clay (Amal Kumar); concrete_cat_statue (Rico Cilliers, Riley Queen); spinning_wheel_01 (Sofia Pahaoja); painted_wooden_bench (Kirill Sannikov); brass_goblets (Tina)

**Loaded from the web, not stored here:** [three.js](https://threejs.org) (MIT), and the fonts Marcellus, Sorts Mill Goudy and Alegreya Sans from [Google Fonts](https://fonts.google.com) (SIL Open Font License).

**Voice:** Robert, made with [ElevenLabs](https://elevenlabs.io) text to speech. **Music and ambient sound:** there are no recordings; `sound.js` makes them live.
