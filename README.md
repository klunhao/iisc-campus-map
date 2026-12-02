# IISc Campus Map

An illustrated 3D world and 2D map of the [Indian Institute of Science](https://iisc.ac.in), Bengaluru, drawn entirely in code from OpenStreetMap data. Installable on a phone or laptop, and it opens offline.

**Live: https://klunhao.github.io/iisc-campus-map/**

![The campus in 3D](docs/screenshot.jpg)

- Building positions, footprints and names come from OpenStreetMap; landmark buildings (Main Building, JRD Tata Library, …) are modelled from photos.
- **How accurate it is:** the map is only as right as OpenStreetMap, which has gaps and mistakes on campus. Corrections from people who know the campus are what fix it: report one from the map ("Help map the campus") or see [CONTRIBUTING.md](CONTRIBUTING.md). Fixes are kept in `campuses/iisc/overrides.json`, each with its source, and `npx campus upstream iisc` lists the ones to send back to OpenStreetMap ([`campuses/iisc/upstream.md`](campuses/iisc/upstream.md)).
- A map key and index in the spirit of the official IISc campus map, search, an info card per place with photos, the time of day in 3D, and shareable links (`?b=<building id>`, `?time=19:30`).

## Engine and pack

The code that draws the map is [campus-map-engine](https://github.com/klunhao/campus-map-engine), which makes maps of any campus. This repo is IISc's part:

| Path | What |
| --- | --- |
| `campuses/iisc/` | the IISc pack: `config.json` (name, links, feedback form), `style.json` (look), `overrides.json` (hand-checked fixes, each with a source), `photos.json` and `photos/`, `landmarks/` (the hand-made landmark models), `data.mjs` (what only IISc knows about its data), `raw/` (OSM), `campus.json` (built) |
| `campuses/iisc-plain/` | IISc's data with an empty style (no landmark models, colours or tuning): the engine's default look, to see what the style adds. Copy `campuses/iisc/campus.json` in, then open `?pack=iisc-plain` |
| `site.js` | the campus this site opens on |
| `manifest.webmanifest`, `icons/` | the installed app's name and icons (`npx campus-pwa`) |

## Run it

```sh
npm install
npm run serve          # http://127.0.0.1:8777/
npm run build          # campuses/iisc/campus.json from raw/ and overrides.json
npm run check          # validate and check the pack
npm run shot -- "index.html?view=3d" .shots/check.png
```

To work on the engine at the same time, link your checkout of it: `npm link` in campus-map-engine, then `npm link campus-map-engine` here. Anything that would help every campus (a tool, a check, a rendering rule) goes in the engine.

Publishing: a push to `main` builds the site (`npx campus-site`) and puts it on GitHub Pages.

## Licence

Code and settings: [MIT](LICENSE). Map data: © OpenStreetMap contributors, [ODbL](campuses/iisc/LICENSE.md). Keep the OpenStreetMap credit visible.
