# IISc Campus Map

An illustrated 3D world and 2D map of the [Indian Institute of Science](https://iisc.ac.in), Bengaluru, drawn entirely in code from OpenStreetMap data: no image or model files, every building and tree is generated. Installable on a phone or laptop, and it opens offline.

**Live: https://klunhao.github.io/iisc-campus-map/**

![The campus in 3D](docs/screenshot.jpg)

- **The whole campus in 3D and 2D**, drawn from OpenStreetMap: buildings coloured by use, the landmarks (Main Building, JRD Tata Library, J.N. Tata Auditorium, the pool) modelled from photos, the trees, roads and gates, people walking and cycling.
- **Any time of day** in 3D: the real sun over Bengaluru, dusk, night with lit windows and street lights. Turn the **day dial**: a wheel on the screen's edge on phones, a small watch with a day bar on desktop. Links can carry a time (`?time=19:30`).
- **Find things:** search, an info card per place with photos, a map key and index in the spirit of the official IISc map (departments, offices, hostels, food), markers for canteens, ATMs, toilets, post, parking.
- **An app on your phone:** install it from the map, it opens offline, and it offers Reload when a new version is out. Search and buttons at the bottom on phones; buttons on the left or right in settings.
- **How accurate it is:** the map is only as right as OpenStreetMap, which has gaps and mistakes on campus. Corrections from people who know the campus fix it: tap "Help map the campus" (pins on the map, photos welcome) or see [CONTRIBUTING.md](CONTRIBUTING.md). Fixes are kept in `campuses/iisc/overrides.json`, each with its source, and `npx campus upstream iisc` lists the ones to send back to OpenStreetMap ([`campuses/iisc/upstream.md`](campuses/iisc/upstream.md)).

| Dusk, desktop | Night, phone |
| --- | --- |
| <img src="docs/dusk-dial.jpg" alt="The campus at 6:20 pm, with the watch-style day dial"> | <img src="docs/phone-night.jpg" width="220" alt="The campus at 8:30 pm on a phone, with the day wheel"> |

![The 2D map](docs/map-2d.jpg)

What changed in each release: [CHANGELOG.md](CHANGELOG.md). Ideas being worked on: [issues](https://github.com/klunhao/iisc-campus-map/issues).

## Engine and pack

The code that draws the map is [campus-map-engine](https://github.com/klunhao/campus-map-engine), which makes maps of any campus. This repo is IISc's part:

| Path | What |
| --- | --- |
| `campuses/iisc/` | the IISc pack: `config.json` (name, links, feedback form), `style.json` (look), `overrides.json` (hand-checked fixes, each with a source), `photos.json` and `photos/`, `landmarks/` (the hand-made landmark models), `data.mjs` (what only IISc knows about its data), `raw/` (OSM), `campus.json` (built) |
| `campuses/iisc-plain/` | IISc's data with an empty style (no landmark models, colours or tuning): the engine's default look, to see what the style adds. Copy `campuses/iisc/campus.json` in, then open `?pack=iisc-plain` |
| `site.js` | the campus this site opens on, the visit counter, the switch between looks |
| `tools/ghibli.mjs` | publishes the earlier, painted look at `ghibli/`, built from the last commit that had it |
| `manifest.webmanifest`, `icons/` | the installed app's name and icons (`npx campus-pwa`) |

[Tree species by location, visual references and modelling assumptions](docs/tree-references.md)

## Astra building studies

Use the buildings button on the map to open the library. Choose **Custom** for the 22 studies, **Original** for the earlier model where available, or **Basic block** for the generic rendering of the selected footprint. [Open Sarvam and the hostels](http://127.0.0.1:8777/models.html?collection=Custom&m=astra-sarvam&v=area&d=full) or [read the reference register](docs/sarvam-references.md).

[B Block, Aryabhata and engineering references](docs/hostels-engineering.md) include camera links and colour estimates.

On the map, use **OSM** and **Detailed** to switch packs. Both share the same coordinate origin. [Detailed neighbourhood](http://127.0.0.1:8777/?view=3d&cam=-300,-387,345) · [OSM baseline](http://127.0.0.1:8777/?pack=iisc-osm&view=3d&cam=-300,-387,345). The baseline uses the saved OSM snapshot and generic rendering, with estimates for missing heights. `npm run build` refreshes both packs.

## Run it

```sh
npm ci
npm test
npm run serve          # http://127.0.0.1:8777/
npm run build          # campuses/iisc/campus.json from raw/ and overrides.json
npm run check          # validate and check the pack
npm run shot -- "index.html?view=3d" .shots/check.png
```

The archive in `vendor/` is an unreleased snapshot of the engine with canopy support. The lockfile pins its contents. Once a release includes canopy support, switch the dependency to that tag, remove the archive and regenerate the lockfile.

To work on the engine at the same time, link your checkout of it: `npm link` in campus-map-engine, then `npm link campus-map-engine` here. Anything that would help every campus (a tool, a check, a rendering rule) goes in the engine.

Publishing: a push to `main` builds the site (`npx campus-site`) and puts it on GitHub Pages.

## Licence

Code and settings: [MIT](LICENSE). Map data: © OpenStreetMap contributors, [ODbL](campuses/iisc/LICENSE.md). Keep the OpenStreetMap credit visible.
