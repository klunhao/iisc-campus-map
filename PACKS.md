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
  photos.json, photos/   optional card photos (CONTRIBUTING.md); named by config.json `photos`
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

Other fields are added as the work needs them (document each here). Expected additions: `osm.bbox` / `osm.way` for campuses that are not a relation.

#### What the UI reads

Only `name` is needed for the UI to read well; everything else is optional, and what has no value is left out of the page (no empty rows, no dead links). A pack with just `{ "id", "name", "city", "country" }` is the test (`campuses/demo-min/`, see Checking).

| Field | What it does | Without it |
| --- | --- | --- |
| `name` | The caption's title (bottom left), the page description | no title in the caption |
| `short` | The tab title (`<short> Campus`) and the loader's title (`<short> <city>`) | `name` is used for both |
| `city` | Under the name in the caption; in the loader title and the page description | left out |
| `links.feedbackForm` | "Help make this map": every topic opens this form, with `about` (the topic), `id`, `place` and `source` in the link (hidden fields of the form) | topics open the repo's issue forms |
| `links.repo` | The map's GitHub repo: the panel's "open source" line and "How to contribute" (`CONTRIBUTING.md` on `main`); issue forms `place.yml`, `story.yml`, `photo.yml`, `idea.yml` when there is no form | no such line. With no form either: no panel, no sticker, no Contribute link, no card foot link |
| `links.app` | The repo of the app built on the map (directions, floor plans): named in the same line, and turns on the "What's on each floor" topic | that topic is hidden |
| `photos` | The photos file inside the pack (IISc: `"photos.json"`). Also adds the photo credit line to the help | no photos are asked for |
| `hero` | `?cam=main` in 2D frames it; first of the quick searches | the whole campus; no such chip |
| `quick` | The chips under the empty search field, in order: `{ "label", "find": "<name or id>" }` goes to that place, `{ "label", "ask": "<word>" }` searches the word | the hero, then Library, Food, Toilets, ATM, Parking. Either way a chip that finds nothing on this campus is not shown |
| `dropFromNames` | See above: dropped from the end of a short name (", IISc"), from the start of a gate's name in "5 min walk from …", and optional in a search | names are shown as they are |
| `divisions` | The order of the department groups in the index (the `division` of buildings in campus.json) | groups the data has, by name; no groups in the data: one plain list |
| `useLabels` | Own words for the map key's building uses, by key: `{ "hostel": "Hostels" }`. Keys and the default words are in `src/uses.js` | the defaults ("Student housing", …) |
| `text.keyHelp` | The help's line about the map key, when the campus has its own words for it | "… every department, residence and place to eat by group." |

Which campus a copy of the map opens on is `DEFAULT_PACK` in `src/main.js`; `index.html` itself names no campus (the title and description are set from the pack when it loads).

### style.json

Deep-merged over the engine's defaults. Keys (to be filled by the look work): `palette` (merged into src/palette.js's object before any view is built), `trees` (species mix, avenue rules), `buildings` (per-id style rules, generation rules), `labels` (per-id 2D icons), `landmarks` (ids claimed by the pack's landmark models), `aprons`… Each key documented here when added.

## Runtime

`startCampusMap({ pack: 'campuses/iisc/' })`. The shell (src/shell.js) loads `config.json` and `style.json` through `src/pack.js` before the UI and any view; `campus.json` is fetched in parallel. Engine modules import `{ pack }` from `src/pack.js` and read `pack.config` / `pack.style` **at build time** (inside the functions that build things), never at import time. `pack.url('x')` resolves a path inside the pack. `app.pack` is the same object.

## Checking

- Baselines (before any engine work) are in `.shots/baseline/` (not in git; copy them into a worktree if you need them): `3d-home`, `3d-main`, `3d-library`, `3d-low` (with campus life), the stills `3d-home-still`, `3d-main-still`, `3d-library-still` (`&only=buildings,landmarks,nature,props`, no people), `2d-home`, `2d-main`, `2d-era`, and `campus.json` (the built data).
- Their URLs: `3d-home-still` = `?view=3d&q=high&only=buildings,landmarks,nature,props`; `3d-main-still` = same plus `&cam=Main%20Building`; `3d-library-still` = plus `&cam=JRD%20Tata%20Memorial%20Library`; `2d-home` = `?view=2d`; `2d-main` = `?view=2d&b=w93585381`; `2d-era` = `?view=2d&cam=Main%20Building`.
- Take a shot: `node tools/shot.mjs "<url>" out.png --wait=7000` (it serves the repo on a free port itself; exit 1 = console error). Another pack: add `&pack=<id>` (loads `campuses/<id>/`).
- The UI with no specifics: `campuses/demo-min/` has only the smallest config.json and an empty style.json. Give it data (`cp campuses/iisc/campus.json campuses/demo-min/`, gitignored) and open `?view=2d&pack=demo-min`: no text or link of another campus may show, and nothing may be empty or broken (caption, loader, help, search chips, map key; there is no Contribute anywhere, as it has no links).
- Compare: `node tools/compare.mjs .shots/baseline/x.png out.png --diff diff.png`. 2D shots must be identical (0.000%). 3D stills vary by up to ~2% from tree sway between runs: look at the diff image; red only along tree edges is noise, red on buildings, roofs, ground or whole trees is a real change.
- Data: `campus.json` built from the pack must be byte-identical to the baseline (`cmp`).
