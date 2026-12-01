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
- `climate`: free wording that names a climate band (see style.json, "band"); left out, the band comes from `center`. It picks the tree mix and the building colours.
- `timezone`: the campus's IANA time zone (IISc: `"Asia/Kolkata"`). The 3D view shows the time of day at the campus (sun, sky, lit windows, street lamps after dark) and the help's Time slider sets a time on that clock; left out, the zone is guessed from the longitude, to the half hour.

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

The look, on top of the engine's rules. `{}` is a complete style: the engine then decides everything from the data (see "What the engine decides by rule"). Every key is optional. The format is closed on purpose: enums, ids from `campus.json`, numbers with ranges and colours as `#rrggbb`, no code, so a script can check a file and a small model can fill it. Unknown keys are ignored. `node tools/campus.mjs validate <id>` checks a file against this table: the closed menus strictly (taken from the engine's own lists, so the two never disagree), ids against `campus.json`, the free-form keys (`palette`, `labels.icons`, `labels.anchors`, `shuttles`, `props`, `trees.species`, `camera.hero` / `overview`) only for their shape. The engine also drops a `detail`, tree mix or species value outside its set when it reads one, and the rule's own answer stands.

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
| `detail.preset` | `performance` `balanced` `quality` | `balanced` | `campus.mjs new` writes it from the outline's size, and `check` works it out again from the built numbers: `performance` above 600 buildings, 400 ha or 3000 campus roads; `quality` below 120 buildings, 60 ha and 600 roads; else `balanced`. What the three tiers draw: `balanced` is the table in CONTRACT.md; `performance` makes each tier a step lighter; `quality` gives the middle tier following shadows and more life. |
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

## Data pipeline (`tools/campus.mjs`)

Node only, no npm dependencies, no model. Every command can be run again: the same input gives the same output (`build` leaves `campus.json` untouched when only the build date would change; `validate` and `check` only read).

```
node tools/campus.mjs new --find "University of California, Los Angeles"   # lists OSM candidates, picks nothing
node tools/campus.mjs new ucla --relation 7493269      # or --way <n> for a campus drawn as one closed way
node tools/campus.mjs fetch ucla                       # raw/osm_campus.json, raw/osm_context.json, raw/overture_bld.geojson
node tools/campus.mjs build ucla                       # raw/ + overrides.json + data.mjs -> campus.json, with a report
node tools/campus.mjs validate ucla                    # config.json and overrides.json against the formats below
node tools/campus.mjs check ucla                       # pass/fail (exit 1 on a failure), coverage numbers, to-do list
```

| Command | Reads | Writes | Notes |
| --- | --- | --- | --- |
| `new --find "<name>"` | Overpass | nothing | universities, colleges and research institutes whose name, short name or alternative name matches; biggest first, with size, centre and OSM link |
| `new <id> --relation <n>` / `--way <n>` | Overpass (the element's tags and extent; the town and country its centre is in) | `config.json`, `style.json` (`{}`), `LICENSE.md` | refuses to overwrite a `config.json` without `--force` |
| `fetch <id>` | Overpass, Overture | `raw/` | `--only campus\|context\|overture`, `--no-overture`. One request at a time, 3 s apart, User-Agent `campus-map-engine`, waits and retries on HTTP 429/502/503/504. Responses are saved as sent |
| `build <id>` | `raw/`, `config.json`, `overrides.json`, `data.mjs` | `campus.json` | `--list [--all]` prints the building table. Exit 1 when the result fails the sanity checks |
| `validate <id>` | `config.json`, `style.json`, `overrides.json`, `raw/` | nothing | `--json`. Exit 1 on an error |
| `upstream <id>` | `overrides.json`, `campus.json`, `raw/` | `upstream.md` | the pack's fixes that OpenStreetMap lacks, as a list to send back: each with lat/lon, evidence, a link to the OSM editor and to a new OSM note. `ready` = from someone's own knowledge (a `source` saying "reported by", "survey", "on the ground"); `verify first` = from a source OSM cannot copy (official maps, Google). `--json` |
| `feedback <id>` | `config.json` (`links.feedbackForm`), `campus.json`, a Tally API key (`~/.campus-map/tally-key`) | `~/.campus-map/feedback/<id>/inbox.md` (private, never in the repo) | visitors' responses to the feedback form, each with its pins in campus metres, the names near them and a suggested `overrides.json` entry; `mark <sid> applied\|declined\|later` tracks what was done (AGENTS.md step 4c) |
| `check <id>` | everything above | nothing | `--all`, `--json`. Exit 1 on a failed check; warnings do not fail |

Overture footprints fill buildings OSM does not have. They are downloaded with the Overture Maps tool (`overturemaps download --bbox=<west,south,east,north> -f geojson --type=building`, from `pip install overturemaps`). `fetch` uses it only when it is already installed and skips with a message when it is not; the build works without the file.

The three levels of help, and what each needs from this pipeline:

- **L0, no model**: the commands above. Rules only.
- **L1, small model**: fills the closed formats below as JSON, one `check --json` to-do at a time, then runs `validate` (which says exactly what is wrong) and `build`. Never writes code.
- **L2, frontier model**: writes new rules (general ones into `tools/lib/classify.mjs` so they become L0 defaults; campus-only ones into the pack's `data.mjs`).

### config.json fields the pipeline owns

`validate` checks these; fields of other parts of the engine (UI text, look) are left alone.

| Field | Type | Required | Effect |
| --- | --- | --- | --- |
| `id` | string, lowercase letters, digits, dashes | yes | must equal the folder name |
| `name` | string | yes | `meta.name` (with `city` added when the name does not already hold it) |
| `short` | string | no | the campus's short name (OSM `short_name`) |
| `city` | string | no | from `addr:city`, else the administrative area (level 8) around the centre |
| `country` | two capital letters | no | ISO 3166-1 code, from `addr:country`, else the country around the centre |
| `osm.relation` | whole number | one of the two | the OSM multipolygon relation that is the campus outline |
| `osm.way` | whole number | one of the two | the same for a campus drawn as one closed way (`meta.osmWay` instead of `meta.osmRelation`) |
| `osm.styleTags` | boolean | no | default true: keep the OSM tags the look rules read (building and roof colour and material, start date on buildings; species, genus, leaf type on trees, as a third element `[x, y, {tags}]`). IISc sets false: its look is set by hand in style.json, and its data stays as before |
| `osm.keepTags` | list of strings | no | extra OSM tags copied onto each building's `tags` (IISc: `["name:kn"]`, the name in the local script) |
| `center` | `{ "lat": number, "lon": number }` | no | centre of the outline's extent, written by `new` |
| `hero` | building id | no | must be a building in `raw/`; `check` suggests the biggest named building when it is missing |
| `dropFromNames` | list of strings | no | dropped from the end of names in labels ("Gymkhana, IISc" → "Gymkhana"); `new` writes `[short]` |

### overrides.json format

Hand-checked fixes on top of OSM and Overture, applied by `build`. An object with any of the sections below; keys starting with `_` are notes and are ignored. Ids are the build's (`w123` an OSM way, `r456` a relation, `o1a2b3c4d5` an Overture footprint, `x_name` a building added by hand; list them with `build <id> --list --all`). `validate` reports unknown sections, wrong types, values outside the allowed ones, and ids that are not in `raw/`.

| Section | Shape | Effect |
| --- | --- | --- |
| `buildings` | `{ "<building id>": { …fields below… } }` | patches one building (shallow merge; `tags` merged key by key); sets `overridden: true` |
| `add` | `[{ "id": "x…", "footprint": [[x, y], …], …building fields… }]` | adds a building that neither OSM nor Overture has (`source: "manual"`). `id` is your own and starts with `x`; `footprint` is the outline's corners in order; the other fields are those of a `buildings` patch. Height is estimated unless `levels` or `height` is given. `build` warns when it overlaps another building |
| `merge` | `[{ "into": id, "ids": [id, …], "why"?: string }]` | joins the footprints of `ids` into `into` (pieces of one roof); the pieces are dropped |
| `annex` | `[{ "parent": id, "ids": [id, …], "kind"?: kind, "why"?: string }]` | marks `ids` as parts of `parent` (`partOf`): no label of their own, height copied from the parent when unknown |
| `remove` | `[id, …]` | drops footprints that are not buildings |
| `gates` | `[{ "id": string, "name"?: string \| null, "at"?: [x, y], "priority"?: 1 \| 2 \| 3, "aliases"?: [string], "closed"?: bool, "minor"?: bool, "access"?: string, "note"?: string }]` | the campus entrances, most important first. `id` is an OSM node (`n123`) or, with `at`, any id. Named ones become `pois` of kind `gate` and labels; unnamed `minor` ones go to `minorGates` |
| `pois` | `[{ "id": string, "kind": string, "at": [x, y], "name"?: string, "aliases"?: [string], "approx"?: bool, "note"?: string, "source"?: string }]` | places with no footprint in OSM |
| `poiPatches` | `{ "<poi id>": { "name"?, "kind"?, "aliases"?, "note"?, "remove"?: true, "source"? } }` | changes fields of an OSM point; `"remove": true` drops a point that is in the wrong place or no longer there (say why in `note`) |
| `labels` | `[{ "text": string, "at": [x, y], "kind"?: "building" \| "area" \| "road", "priority"?: 1 \| 2 \| 3, "id"?: string, "short"?: string, "angle"?: radians, "areaKind"?: string, "outside"?: bool }]` | adds a map label, or replaces the computed one with the same `text` |

`[x, y]` is metres east and north of `meta.origin`. Fields of a `buildings` patch (all optional):

| Field | Type | Effect |
| --- | --- | --- |
| `name`, `short`, `label` | string | the name, its abbreviation, the text on the map (worked out from `name` when not given) |
| `kind` | `academic` \| `residential` \| `hall` \| `amenity` \| `admin` \| `utility` \| `other` | what the building is; also sets the storey height used for estimates |
| `use` | `academic` \| `office` \| `hall` \| `hostel` \| `housing` \| `food` \| `amenity` \| `bank` \| `guest` \| `club` \| `sports` \| `other` | its category on the map key |
| `division` | string | the group an academic building is listed under |
| `levels` | number, 0.5 to 80 | storeys; `height` is worked out when not given; sets `heightSource: "override"` |
| `height` | number of metres, 1 to 330 | wall height; `levels` is worked out when not given |
| `roof` | string | an OSM `roof:shape` value |
| `depts`, `places`, `aliases` | list of strings | replace the computed list |
| `addDepts`, `addPlaces`, `addAliases` | list of strings | add to the computed list |
| `tags` | object of strings | merged into the building's `tags` |
| `partOf` | building id | same as an `annex` entry |
| `construction` | true \| false | a site, not a finished block |
| `note`, `source` | string | why, and where the fact is from (kept in `campus.json`; `source` as `overrideSource`) |

A pack may keep fields of its own in these entries by naming them in `data.mjs` (`overrideFields`; IISc: `map2019`, the numbers of its official map). Any other unknown field is a `validate` warning.

### `check --json`

`{ ok, checks: [{ ok, level: "fail" | "warn", text }], coverage: { size, campus, buildings, names, heights, use, roads, areas, trees, pois, labels, heroSuggestion, detail }, todo: [...] }`. `coverage.size` holds the numbers behind `detail`: `{ buildings, areaHa, roads, trees, campusJsonKB, detail }`.

Each `todo` item is `{ code, id, what, fix }`, biggest building first within a code. `fix` is one of `{ file, at, value }` (set the field at path `at` to exactly `value`), `{ file, at, fields }` (add these fields to the object at `at`; each field says what goes in it and its allowed values) or `{ run }` (a command).

| Code | Meaning | Fix |
| --- | --- | --- |
| `INVALID_*` | a format error from `validate` | the field path and what is expected |
| `BROKEN` | a sanity failure (bad ring, NaN, missing height) | `remove` the building, or repair it in OSM and fetch again |
| `STALE`, `NOT_BUILT` | `campus.json` is older than its sources, or missing | `build` |
| `HERO_MISSING`, `HERO_UNKNOWN` | `config.hero` not set, or not a building | `config.json` `hero`: the suggested id |
| `DETAIL_MISSING`, `DETAIL_HEAVY` | `style.json` `detail.preset` not set, or heavier than the size suggests | `style.json` `detail.preset`: the suggested value |
| `KIND_UNKNOWN` | a named building no rule could classify (`kind: "other"`) | `overrides.json` `buildings.<id>`: `kind` and `use` |
| `USE_UNKNOWN` | a named building with `use: "other"` | `buildings.<id>`: `use` |
| `NAME_MISSING` | an unnamed building of 400 m² or more | `buildings.<id>`: `name`, `source` |
| `HEIGHT_ESTIMATED` | a building of 1000 m² or more whose height is a guess | `buildings.<id>`: `levels`, `source` |
| `NO_OVERTURE` | no Overture footprints fetched | install the tool, `fetch --only overture`, `build` |

### data.mjs (optional build hooks)

What only this campus knows about its own data, as code (L2 work). Every export is optional; a pack without the file gets the general rules.

| Export | Shape | Effect |
| --- | --- | --- |
| `words` | `{ kind: { <kind>: RegExp }, use: { <use>: RegExp } }` | local names (lowercase) tried next to the general English words of that kind or use |
| `shorts` | `[[RegExp, "short"], …]` | everyday abbreviations of building names |
| `overrideFields` | `["field", …]` | extra fields kept from `overrides.json` entries |
| `use(b)` | `→ { use, division? } \| null` | a building's use from the campus's own sources, before the general rules |
| `labels` | `{ always, areaAlways, areaSkip, areaClose, memorial }`, each a RegExp on names | label priorities: buildings and areas always shown, areas never labelled, areas labelled only close up, memorials that get a label. Without `always`, the hero building and the eight named places that count most (a Wikipedia or Wikidata tag in OSM first, then size) are always shown |
| `enrich(out, ctx)` | function | last changes to the data before roads and labels are built |
| `summary(out)` | `→ ["line", …]` | extra lines in the build report |

## Runtime

`startCampusMap({ pack: 'campuses/iisc/' })`. The shell (src/shell.js) loads `config.json` and `style.json` through `src/pack.js` before the UI and any view; `campus.json` is fetched in parallel. Engine modules import `{ pack }` from `src/pack.js` and read `pack.config` / `pack.style` **at build time** (inside the functions that build things), never at import time. `pack.url('x')` resolves a path inside the pack. `app.pack` is the same object.

## Checking

- Baselines (before any engine work) are in `.shots/baseline/` (not in git; copy them into a worktree if you need them): `3d-home`, `3d-main`, `3d-library`, `3d-low` (with campus life), the stills `3d-home-still`, `3d-main-still`, `3d-library-still` (`&only=buildings,landmarks,nature,props`, no people), `2d-home`, `2d-main`, `2d-era`, and `campus.json` (the built data).
- Their URLs: `3d-home-still` = `?view=3d&q=high&only=buildings,landmarks,nature,props`; `3d-main-still` = same plus `&cam=Main%20Building`; `3d-library-still` = plus `&cam=JRD%20Tata%20Memorial%20Library`; `2d-home` = `?view=2d`; `2d-main` = `?view=2d&b=w93585381`; `2d-era` = `?view=2d&cam=Main%20Building`.
- Take a shot: `node tools/shot.mjs "<url>" out.png --wait=7000` (it serves the repo on a free port itself; exit 1 = console error). Another pack: add `&pack=<id>` (loads `campuses/<id>/`).
- The UI with no specifics: `campuses/demo-min/` has only the smallest config.json and an empty style.json. Give it data (`cp campuses/iisc/campus.json campuses/demo-min/`, gitignored) and open `?view=2d&pack=demo-min`: no text or link of another campus may show, and nothing may be empty or broken (caption, loader, help, search chips, map key; there is no Contribute anywhere, as it has no links).
- Compare: `node tools/compare.mjs .shots/baseline/x.png out.png --diff diff.png`. 2D shots must be identical (0.000%). 3D stills vary by up to ~2% from tree sway between runs: look at the diff image; red only along tree edges is noise, red on buildings, roofs, ground or whole trees is a real change.
- Data: `campus.json` built from the pack must be byte-identical to the baseline (`cmp`).

## Known engine issues

Open problems in the engine (`src/`, `tools/`), found while building campuses. A pack cannot fix these; the workaround column says what to do meanwhile. When you find a new one, add a row (what you saw, where, which campus); when you fix one, delete its row in the same commit.

### Data pipeline

| Issue | Seen on | Workaround for a pack |
| --- | --- | --- |
| **Building kinds from English words only.** Names like "Commons", "Terrace", "Court", "Apartments", and any non-English word ("gebouw", "kliniek", "Ketelhuis") leave the kind unknown. `building=school` comes out `other`, `building=commercial` `amenity`, a grandstand an unnamed amenity, a parking structure a one-storey `utility` block | UCLA, TU Delft, MIT | `overrides.json` `kind` / `use`, with evidence |
| **The hero suggestion is the biggest named building**, which is rarely the campus's best-known one (Center for Health Sciences at UCLA, the student centre at IIT Bombay) | every campus | set `config.json` `hero` yourself (AGENTS.md step 4) |
| **`campus.json` over the 700 KB budget** on big or path-dense campuses: UCLA 800 KB, MIT 988, TU Delft 1232, UC Berkeley 1452. Mostly footways and the context around the campus | UCLA, MIT, TU Delft, UC Berkeley | none; `check` warns. Phones load it slowly |
| **Overture gap-fill is untested.** `fetch` needs the `overturemaps` tool, which is not installed here, so it is skipped | every new campus | fine without it (`NO_OVERTURE`) |
| **The city comes from the admin area round the outline's centre**, which is wrong when the outline reaches into the next town (UC Berkeley came out "Oakland") | UC Berkeley | fix `config.json` `city` |
| **`new --find` matches names, not abbreviations** ("IIT Delhi Abu Dhabi" finds nothing). Nominatim is sometimes refused; the Overpass fallback then takes minutes | IIT Delhi Abu Dhabi, IIT Bombay | the full official name; or look the id up on openstreetmap.org |
| **The public OpenStreetMap servers are often overloaded** (502, 504, no answer). `fetch` tries three servers in turn; with several fetches at once it can run out of tries. Commands run for minutes with little output, and an agent's shell may move them to the background | all, worst with parallel runs | run one `fetch` at a time; run it again later if it fails |
| **Overlapping buildings are only warned about** (OSM relations and their parts drawn twice; Main and Admin buildings sharing ground) | MIT, IIT Delhi | `overrides.json` `merge` / `annex` / `remove` |
| **`build --list` has no name filter** and shows no `ref` or `alt_name`, so a building named by number ("10" = MIT's Great Dome) is hard to find | MIT | search `raw/osm_campus.json` for the name or `alt_name` |
| **`check` output is noisy**: hundreds of "self-intersecting ring replaced by convex hull" notes bury the to-dos | TU Delft | read `check --json` instead |
| **No tool lines an official campus map up with the data.** Finding what OSM misses (step 4b) means fitting the map image to `campus.json` by hand: IISc's 2016 map was fitted with a one-off script (scale, offset, small rotation; good to about 10 m) that is not in the repo | IISc | compare the map with the 2D shot by eye; trace `add` outlines from it |
| **`add` takes only whole buildings.** A missing wing or part of a mapped building cannot be added (`merge` joins only footprints that exist), so it stays missing | IISc (Hoysala block, hostel wings) | add the wing in OpenStreetMap; list it in `upstream.md` |
| **Hand-added buildings are simple traced outlines** with estimated heights, and nothing marks them as unchecked on the map | IISc | say so in the entry's `note`; set `levels` from a photo |
| **`upstream` decides "ready" from words in `source`** ("reported by", "survey", "on the ground"); a source worded otherwise lands in "verify first" | IISc | word the `source` of first-hand fixes that way |

### 3D and 2D look

| Issue | Seen on | Workaround for a pack |
| --- | --- | --- |
| **A NaN in some 3D geometry** logs "computeBoundingBox(): Computed min/max have NaN values", so `shot.mjs` exits 1 although the data passes `check`. Which object is not known yet | UC Berkeley | none; report it, the map still draws |
| **The opening view frames the whole outline.** A campus whose outline takes in hills or a lab (UC Berkeley: about 800 ha) opens with the main campus small in a corner | UC Berkeley | `style.json` `camera.overview` |
| **Ground does not follow the climate**: arid and mediterranean campuses get lush green lawns; only trees and buildings change | any dry campus | none |
| **Streets outside the campus look like noisy contour rings in 3D** where the city around is dense and hilly | UCLA | none |
| **Landmarks are hand-made per campus** (IISc only). There are no reusable building types with settings yet (a tower, a dome, a quad), so famous buildings elsewhere draw as plain blocks | every campus but IISc | none at level 1 |
| **Indian details in generic code**: flag colours and gate style in props, the e-rickshaw campus shuttle | campuses outside India | leave `shuttles` and `props.gates` out of `style.json` |
| **The tree list lacks some species** (no coral tree, for UCLA's "Coral Tree Walk") | UCLA | the nearest species in `trees.avenues`, or `trees.species` on an existing model |
| **Pin picking and the dev change view work in 2D only**: in 3D, "Something's missing" switches to 2D first, and `?changes=1` lists changes without outlines | IISc | none needed |
| **`camera.fronts` cannot be worked out from the data**: nothing in OSM says which side a building's entrance faces | every campus | set it only from a photo or a page |

### Packs to redo

| Pack | Problem |
| --- | --- |
| `mit` | `raw/osm_context.json` was edited by hand (two grass areas removed to get past a bug that is now fixed). Run `fetch mit` again so `raw/` is plain OSM |
