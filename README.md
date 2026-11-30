# IISc Campus Map

An illustrated 3D world and 2D map of the [Indian Institute of Science](https://iisc.ac.in), Bengaluru, drawn entirely in code from OpenStreetMap data. No image, texture or model files in the map itself: every building, tree, gate and road is generated with three.js from the map data. The only pictures are openly licensed photos in a place's info card, credited there.

**Live: https://klunhao.github.io/iisc-campus-map/**

![The campus in 3D](docs/screenshot.jpg)

- Building positions, footprints and names come from OpenStreetMap; landmark buildings (Main Building, JRD Tata Library, …) are modelled from photos.
- **How accurate it is:** the map is only as right as OpenStreetMap, which has gaps and mistakes on campus (a building not drawn, a shop pinned in the wrong place, something that has since moved). Corrections from people who know the campus are what fix it: report one from the map ("Help make this map") or see [CONTRIBUTING.md](CONTRIBUTING.md). Fixes are kept in `campuses/iisc/overrides.json`, each with its source, and `node tools/campus.mjs upstream iisc` lists the ones to send back to OpenStreetMap ([`campuses/iisc/upstream.md`](campuses/iisc/upstream.md)).
- Runs on budget phones: three detail tiers (low, medium, high) picked for the device, and the 2D map on devices too weak for 3D.
- A map key and index in the spirit of the official IISc campus map: buildings coloured by use (departments, offices, hostels, food, …) or by era; tap a category to find all of it on either map; markers for cafes, ATMs, toilets, post, parking; every department, hostel and canteen grouped as the official index groups them.
- Search, an info card per place, and shareable links (`?b=<building id>`, `?cam=…`).

Walking directions, walk mode and floor plans are in a separate repo, [iisc-campus-app](https://github.com/klunhao/iisc-campus-app), which builds on this one.

## One engine, a pack per campus

The code knows no campus. Everything about one campus is a **pack**, a folder under `campuses/<id>/`: its name and links (`config.json`), its look (`style.json`), its data (`campus.json`), its photos. IISc (`campuses/iisc/`) is the first pack and the one this site opens on; `?pack=<id>` opens another. [PACKS.md](PACKS.md) has the layout, every config field and how to check a pack. To make a map of your own campus, follow [AGENTS.md](AGENTS.md): written so an AI agent (or a person) can do it step by step.

## Run it

```sh
npm install
npm run serve          # http://127.0.0.1:8777/   another pack: http://127.0.0.1:8777/?pack=<id>
```

There is no build step: plain ES modules, with three.js loaded from `node_modules` through the importmap in `index.html`.

## What's where

| Path | What |
| --- | --- |
| `src/world3d/` | the 3D world: scene, ground, buildings, landmarks, nature, props, campus life, labels, detail tiers |
| `src/map2d/` | the illustrated 2D map |
| `src/ui/` | search, info card, map key, buttons, help, "Help make this map" |
| `src/shell.js` | ties it together: both views, camera, selection, URL; `startCampusMap({ pack, plugins })` |
| `src/pack.js` | loads the campus pack; every module reads `pack.config` and `pack.style` from it |
| `src/palette.js` | every colour (a pack's `style.json` can change them) |
| `campuses/<id>/` | a campus pack (layout in `PACKS.md`): `config.json`, `style.json`, `campus.json` (built by `node tools/campus.mjs build <id>` from `raw/`, OSM and Overture, and `overrides.json`, hand-checked fixes), optional `photos.json` and `photos/` |
| `tools/campus.mjs` | the data pipeline, no model needed: `new` (a pack from an OSM relation or way), `fetch`, `build`, `validate`, `check` |
| `dev/` | stand-alone test pages for props and campus life |
| `AGENTS.md` | making a new campus's map, step by step (for agents and people) |
| `PACKS.md` | campus packs: layout, config fields, checking |
| `CONTRACT.md` | the architecture: module interfaces, data schema, coordinates, detail tiers, performance budget |

## Using the map in another project

Add it as a dependency (`npm install github:klunhao/iisc-campus-map`), map it in your importmap, and start it with a pack and plugins:

```html
<script type="importmap">{"imports":{
  "three": "./node_modules/three/build/three.module.js",
  "three/addons/": "./node_modules/three/examples/jsm/",
  "iisc-campus-map/": "./node_modules/iisc-campus-map/src/"}}</script>
```

```js
import { startCampusMap } from 'iisc-campus-map/shell.js';
startCampusMap({ pack: 'node_modules/iisc-campus-map/campuses/iisc/', plugins: [myPlugin] });
```

`pack` is the folder of any pack, your own included. The plugin hooks (`setup`, `select`, `afterView`, `url`, `escape`, …) are listed at the top of `src/shell.js`; iisc-campus-app's `src/plugins/` are worked examples.

## Contributing

Issues and pull requests are welcome. To report a wrong place or add a photo, see [CONTRIBUTING.md](CONTRIBUTING.md) (no code needed). For code changes:

- Check your change with the headless screenshot tool and look at the result: `node tools/shot.mjs "index.html?view=3d" .shots/check.png` (exit code 1 means a console error). It needs Chrome for Testing (`npx playwright install chromium`, or set `CHROME=/path/to/chrome`).
- Keep it simple, clean and fast: no asset files in the map (photos only in the card, see CONTRIBUTING.md), no new dependencies without a strong reason, and stay inside the draw-call budgets in `CONTRACT.md`.
- Nothing about one campus in `src/` or `tools/`: names, links, words and colours of a campus go in its pack (PACKS.md).
- Never invent or move buildings: fix the data in OpenStreetMap or in the pack's `overrides.json` (`campuses/iisc/overrides.json`), with a source.

## Licence

Code: [MIT](LICENSE). Map data: © OpenStreetMap contributors, [ODbL](campuses/iisc/LICENSE.md). Keep the OpenStreetMap credit visible.
