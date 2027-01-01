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

## Credits

- Concept, design and code: Paul Cirigliano
- Photographs: via Wikimedia Commons, under the licenses credited beside each one in the walk
- Satellite images: [Sentinel-2 cloudless](https://s2maps.eu) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0
- Materials and models: [Poly Haven](https://polyhaven.com), CC0
- Voice: Robert, made with ElevenLabs text to speech
