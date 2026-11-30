# Campus packs

This repo is becoming a general engine for illustrated 3D/2D campus maps. Each campus is a **pack**: one folder under `campuses/<id>/`. IISc (`campuses/iisc/`) is the first pack and must keep looking and working exactly as it does today.

## Principles

1. **The core pipeline needs no LLM.** `node tools/campus.mjs new <id> --relation <osm id>` then `fetch`, `build`, `check` must give a good-looking, correct map of any well-mapped campus with no hand work. Everything the engine needs to decide (tree species, building colours, roof style, palette) comes from data and rules: OSM tags, footprint size and height, latitude and climate, the country.
2. **Agents are enhancements on top.** They fix data (overrides), tune the look (style.json), and model landmarks. Every agent task is a short recipe with a script that checks the result, so a small model can do it. Nothing depends on a frontier model's judgment.
3. **Nothing about one campus lives in `src/` or `tools/`.** No ids, names, species lists, colours or text of a specific campus in engine code. Engine code has rules and defaults; packs have the specifics.
4. **IISc must not change.** Prove it with the baselines in `.shots/baseline/` (see Checking).

## Pack layout

```
campuses/<id>/
  config.json      identity and sources (required)
  style.json       the look: palette, trees, building styles, label icons... (required, may be {})
  campus.json      built data (output of tools/campus.mjs build; schema in CONTRACT.md)
  overrides.json   hand-checked data fixes (optional)
  data.mjs         optional build hooks for this campus (e.g. IISc reads uses from its official map numbers)
  landmarks/       optional bespoke models: index.js exports { [buildingId]: build(ctx) }, using src/world3d/landmarks/kit.js
  photos.json, photos/   optional card photos (CONTRIBUTING.md)
  LICENSE.md       data licence notes
  raw/             fetched sources (osm_campus.json, osm_context.json, overture_bld.geojson); not shipped
```

### config.json

```json
{
  "id": "iisc", "name": "Indian Institute of Science", "short": "IISc", "city": "Bengaluru", "country": "IN",
  "osm": { "relation": 9676004 },
  "climate": "tropical-savanna",
  "links": { "repo": "…", "app": "…", "feedbackForm": "…" }
}
```

Shared fields every part of the engine reads the same way:

- `hero`: the building id the home view and the 3D hero label are about (IISc: the Main Building).
- `dropFromNames`: words the campus adds to its own place names, dropped when a name is shown short or searched (IISc: "IISc" in "IISc Main Gate", "Gymkhana, IISc").
- `center`: `{ lat, lon }` of the campus, written by `campus.mjs new` (climate and sun rules can use it).

Other fields are added as the work needs them (document each here). Expected additions: `osm.bbox` / `osm.way` for campuses that are not a relation; UI text (loader title, quick searches, words to drop from names such as ", IISc", department groups for the map key); `hero` (the building the home view frames).

### style.json

Deep-merged over the engine's defaults. Keys (to be filled by the look work): `palette` (merged into src/palette.js's object before any view is built), `trees` (species mix, avenue rules), `buildings` (per-id style rules, generation rules), `labels` (per-id 2D icons), `landmarks` (ids claimed by the pack's landmark models), `aprons`… Each key documented here when added.

## Runtime

`startCampusMap({ pack: 'campuses/iisc/' })`. The shell (src/shell.js) loads `config.json` and `style.json` through `src/pack.js` before the UI and any view; `campus.json` is fetched in parallel. Engine modules import `{ pack }` from `src/pack.js` and read `pack.config` / `pack.style` **at build time** (inside the functions that build things), never at import time. `pack.url('x')` resolves a path inside the pack. `app.pack` is the same object.

## Checking

- Baselines (before any engine work) are in `.shots/baseline/` (not in git; copy them into a worktree if you need them): `3d-home`, `3d-main`, `3d-library`, `3d-low` (with campus life), the stills `3d-home-still`, `3d-main-still`, `3d-library-still` (`&only=buildings,landmarks,nature,props`, no people), `2d-home`, `2d-main`, `2d-era`, and `campus.json` (the built data).
- Their URLs: `3d-home-still` = `?view=3d&q=high&only=buildings,landmarks,nature,props`; `3d-main-still` = same plus `&cam=Main%20Building`; `3d-library-still` = plus `&cam=JRD%20Tata%20Memorial%20Library`; `2d-home` = `?view=2d`; `2d-main` = `?view=2d&b=w93585381`; `2d-era` = `?view=2d&cam=Main%20Building`.
- Take a shot: `node tools/shot.mjs "<url>" out.png --wait=7000` (it serves the repo on a free port itself; exit 1 = console error). Another pack: add `&pack=<id>` (loads `campuses/<id>/`).
- Compare: `node tools/compare.mjs .shots/baseline/x.png out.png --diff diff.png`. 2D shots must be identical (0.000%). 3D stills vary by up to ~2% from tree sway between runs: look at the diff image; red only along tree edges is noise, red on buildings, roofs, ground or whole trees is a real change.
- Data: `campus.json` built from the pack must be byte-identical to the baseline (`cmp`).
