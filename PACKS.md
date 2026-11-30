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
  landmarks/       optional bespoke models, their 2D plans and pictograms (see "Landmark modules"); loaded only when style.json has landmarks.module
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
- `climate`: free wording that names a climate band (see style.json, "band"); left out, the band comes from `center`. It picks the tree mix and the building colours.

Other fields are added as the work needs them (document each here). Expected additions: `osm.bbox` / `osm.way` for campuses that are not a relation; UI text (loader title, quick searches, words to drop from names such as ", IISc", department groups for the map key); `hero` (the building the home view frames).

### style.json

The look, on top of the engine's rules. `{}` is a complete style: the engine then decides everything from the data (see "What the engine decides by rule"). Every key is optional. The format is closed on purpose: enums, ids from `campus.json`, numbers with ranges and colours as `#rrggbb`, no code, so a script can check a file and a small model can fill it. Unknown keys are ignored. `detail`, the tree mixes and `trees.species` are checked against their sets when read (a value outside them is dropped and the rule's own answer stands); the other keys are not yet checked by the engine, so `tools/campus.mjs check` should validate a file against this table.

Three levels use it. L0, no model: `{}`. L1, a small model: fills the keys below from the menus. L2, a frontier model: writes a new rule, species or landmark type, which is folded back into the engine as a new default or a new menu value; only `landmarks.module` points at code, and that code lives in the pack.

Shared menus:

- **tier**: `low` | `medium` | `high`.
- **band** (climate): `tropical` | `arid` | `mediterranean` | `temperate` | `cold`.
- **species** (trees, `src/world3d/nature/species.js`): `rain` `banyan` `gulmohar` `parkia` `copperpod` `mahogany` `mango` `madhuca` `neem` `small` `arjuna` `tabebuia` `tabebuiaY` `bauhinia` `javanica` `jacaranda` `ashoka` `silveroak` `eucalyptus` `casuarina` `badam` `kadamba` `coconut` `royal` `tala` `oak` `maple` `plane` `chestnut` `hawthorn` `beech` `linden` `cherry` `magnolia` `rowan` `birch` `larch` `poplar` `yew` `pine` `spruce` `fir` `olive` `holmOak` `stonePine` `cypress` `acacia` `mesquite` `paloVerde` `tamarisk` `datePalm` `fanPalm`; a flowering one also as `<species>Avenue` (mostly in flower, for a named avenue).
- **model** (tree shapes): `rain` `gulmohar` `dome` `oval` `airy` `column` `silveroak` `eucalyptus` `casuarina` `tiered` `coconut` `royal` `tala`.
- **mix**: `[[species, weight > 0], ...]`.
- **gen**: `heritage` | `midcentury` | `modern`. **facade**: `house` `heritage` `band` `punched` `hostel` `glass` `flats`. **material**: `plaster` `stone` `brick` `rough`. **fascia**: `sage` `teal` `brick` `white`.
- **id**: an id from `campus.json` (`w…`, `r…` a building or area, `n…` a POI).

| Key | Type, allowed values | Default | Effect |
| --- | --- | --- | --- |
| `palette` | object, same shape as `src/palette.js` (colours `#rrggbb`) | none | Deep-merged over the engine palette before any view is built. For a campus's own tints (IISc: its landmark colours in `palette.landmarksRefiner`). |
| `trees.mix.mapped` `.avenue` `.open` `.wood` `.garden` `.ctxWood` `.ctxPark` | mix | the band's mix | Which species grow where: OSM-mapped trees, roadside avenues, open land, woods, gardens and lawns, and the woods and parks outside the campus. |
| `trees.rowTall` | `[species, species]` | the band's (palms in warm bands) | The short rows of tall trees beside some buildings (the first three times in four). |
| `trees.rowSlim` | species | the band's | The longer rows of narrow trees beside some buildings. |
| `trees.avenues` | `[[pattern, species], ...]`, pattern = a regular expression (case ignored) on the road's name | `[]` | A road whose name matches is an avenue of that tree. Checked before the engine's own tree words. |
| `trees.avenueWords` | boolean | `true` | `false`: road names are not searched for the engine's tree words ("Oak Lane", "Palm Drive"). |
| `trees.density` | `{ open, wood, garden }`, each 0 to 1 | the band's (1 in the tropics, 0.4 open land in dry country) | How much of each zone is planted. |
| `trees.keepClear` | `[{ area: id }` or `{ from: building id, to: POI id, halfWidth: 5-60 }]` | `[]` | Ground kept free of trees in both views: an area, or the strip from a building to a monument in front of it. |
| `trees.beds` | list of bloom keys of `palette.natureRefiner.bloom` | `["tabebuia", "copperpod", "gulmohar", "jacaranda"]` | Flower-bed colours. |
| `trees.species` | `{ name: { model, r: [min, max] m, h: [min, max], leaf, bloom?, inBloom? 0-1 } }` | none | A species the engine does not have, on one of its models (leaf and bloom are palette keys). Existing names cannot be replaced. |
| `buildings.byId` | `{ id: { gen, facade?, material?, wall?, accent?, fascia?, panels?, split?, roofColour?, why? } }` | none | A building the pack knows better than the rules. `wall`: `#rrggbb`, or 0-4 = that entry of the generation's wall set; `accent`: `#rrggbb` for frames and fascia; `panels`: coloured panels round the windows; `split`: a wide pitched roof as parallel strips; `why`: where it comes from (a photo, a map). |
| `buildings.palette` | object, same shape as `palette.buildingsRefiner` plus `pitched.tiles` (list of `#rrggbb`), `pitchShare` 0-1, `heritage.brickShare` 0-1, `midcentury.blockBrick` 0-1 | the band's set | The wall, roof and trim colour sets all buildings pick from, laid over the climate's. |
| `landmarks.module` | path inside the pack | none | The pack has landmark models: the engine imports this module (see "Landmark modules"). Without the key nothing is requested. |
| `landmarks.aprons` | list of building ids | `[config.hero]` | Buildings that keep a clear apron of 11 m free of large trees. |
| `labels.landmarks` | list of building ids | `[config.hero]` | Names set larger and ranked first (both views). |
| `labels.landmarks3d` | list of building ids | `labels.landmarks` | The same for the 3D view only, when it should differ. |
| `labels.always3d` | list of building ids | `[]` | Names the 3D view always shows (the hero always is). |
| `labels.anchors` | `{ building id: { at: [x, y], h: metres } }` | over the roof | Where a 3D name stands (the tip of a landmark's tower). |
| `labels.icons` | `{ id: { icon, maxK 0.5-9, scale 0.5-2, below?: "footprint" or metres, text?, type?: "lm" or "b", prio?, minK? } }` | none | 2D pictograms: `icon` is a name the landmark module draws; `maxK`: shown up to this zoom (px per metre); `type`, `prio`, `minK`, `text` for a place that is not a building. |
| `labels.outerRoads` | list of road names | `[]` | Roads round the campus that are always named on the 2D map. |
| `camera.fronts` | `{ building id: azimuth }`, radians, 0 = seen from the south, π = from the north | none | The side a building is shown from when it is picked. |
| `camera.hero` | `{ dy, az, pol 0.2-1.4, dist, distPortrait }` | from the south-east, 230 m | The `cam=main` view of the hero. |
| `camera.overview`, `camera.overviewPortrait` | `{ dx, dy, az, pol, dist }`, metres from the hero | the whole campus, fitted | The opening 3D shot. |
| `shuttles.lines` | `[{ id: "red" "green" "blue" "orange" "purple", stops: [stop key, ...] }]` | none (no shuttles) | The campus shuttle's lines. |
| `shuttles.stops` | `{ key: { b? p? a? gate? nearB? tunnelNear?: pattern, end?: boolean } }` | none | How each stop is found: building, POI or area name, or the campus road end on a public road of that name. |
| `props.gates` | `[[name, x, y], ...]` | `[]` | Gate names from the campus's own maps, used where OSM has no named gate within 45 m. |
| `detail.preset` | `performance` `balanced` `quality` | `balanced` | What the three tiers draw: `balanced` is the table in CONTRACT.md; `performance` makes each tier a step lighter; `quality` gives the middle tier following shadows and more life. |
| `detail.start` | tier | `high` | The automatic start tier never goes above this. |
| `detail.max` | tier | `high` | No tier above this, also when the viewer picks one (an address with `?q=` is a test and is not capped). |
| `detail.tiers.<tier>` | `{ shadows: none static follow, clouds: still drift, outline: bool, cloudShade: bool, msaa: 0 2 4, shadowMap: 1024 2048 4096, dpr: 0.75-2, dprMin: 0.5-1, life: 0-1, trees: 0.2-1 }` | the preset's | One tier's settings. `trees`: the share of its unranked trees drawn (mapped trees and avenues stay). |

Budgets do not move with these keys (CONTRACT.md: draw calls and triangles per tier). A campus with more than 16,000 placed trees draws an even share of the unranked ones, so the triangle budget holds whatever its size.

### What the engine decides by rule

With `style.json` `{}` and no `hero`:

- **Climate band** (`src/world3d/climate.js`): `config.climate` when its wording names a band ("tropical-savanna", "hot desert", "Csb"), else from `config.center` (or the data's origin): boxes for the dry and mediterranean regions of the world, then latitude (under 30° tropical, under 55° temperate, beyond cold).
- **Trees** (`nature/species.js`, `nature/place.js`): the band's mix per zone and its planting density; a road named after a tree is an avenue of it; a mapped tree with OSM tags is that tree (`campus.json` `trees: [x, y, { species, genus, taxon, leaf_type }]`, the third element optional).
- **Buildings** (`buildings/style.js`): the generation from `start_date`, `roof:shape`, height, footprint and use; walls and roofs from the band's sets with seeded variation; `building:colour`, `building:material`, `roof:colour`, `roof:material` in a building's `tags` win.
- **Names**: the hero (when set) largest; no pictograms; no shuttles; the opening shot is the whole campus.

### Landmark modules

`landmarks.module` (IISc: `landmarks/index.js`) default-exports any of:

- `claims(data) -> [building id]`: the buildings its 3D models stand in for (the buildings module skips them).
- `build(data, tools)`: makes the 3D models with the toolkit `src/world3d/landmarks/kit.js`. `tools`: `kit()` a new toolkit, `place(kit, origin, deg, building, name)`, `localizer(origin, deg)`, `safely(name, fn)`, `colours`.
- `plan`: the same landmarks for the 2D map: `buildings(data, t) -> { id: { wall, roof, holes, detail: "none" | "edge" } }`, `landuse(data, t)`, `paint(data, t)` (`t`: the map's paint tools, listed in `campuses/iisc/landmarks/plan.js`).
- `icons(name) -> { w, h, svg }`: the pictograms `labels.icons` names.

The module imports engine files by relative path (`../../../src/world3d/landmarks/kit.js`) and never three.js: the 2D map loads it too.

## Runtime

`startCampusMap({ pack: 'campuses/iisc/' })`. The shell (src/shell.js) loads `config.json` and `style.json` through `src/pack.js` before the UI and any view; `campus.json` is fetched in parallel. Engine modules import `{ pack }` from `src/pack.js` and read `pack.config` / `pack.style` **at build time** (inside the functions that build things), never at import time. `pack.url('x')` resolves a path inside the pack. `app.pack` is the same object.

## Checking

- Baselines (before any engine work) are in `.shots/baseline/` (not in git; copy them into a worktree if you need them): `3d-home`, `3d-main`, `3d-library`, `3d-low` (with campus life), the stills `3d-home-still`, `3d-main-still`, `3d-library-still` (`&only=buildings,landmarks,nature,props`, no people), `2d-home`, `2d-main`, `2d-era`, and `campus.json` (the built data).
- Their URLs: `3d-home-still` = `?view=3d&q=high&only=buildings,landmarks,nature,props`; `3d-main-still` = same plus `&cam=Main%20Building`; `3d-library-still` = plus `&cam=JRD%20Tata%20Memorial%20Library`; `2d-home` = `?view=2d`; `2d-main` = `?view=2d&b=w93585381`; `2d-era` = `?view=2d&cam=Main%20Building`.
- Take a shot: `node tools/shot.mjs "<url>" out.png --wait=7000` (it serves the repo on a free port itself; exit 1 = console error). Another pack: add `&pack=<id>` (loads `campuses/<id>/`).
- Compare: `node tools/compare.mjs .shots/baseline/x.png out.png --diff diff.png`. 2D shots must be identical (0.000%). 3D stills vary by up to ~2% from tree sway between runs: look at the diff image; red only along tree edges is noise, red on buildings, roofs, ground or whole trees is a real change.
- Data: `campus.json` built from the pack must be byte-identical to the baseline (`cmp`).
