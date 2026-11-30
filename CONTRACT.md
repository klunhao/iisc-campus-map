# Campus Map: build contract

A 3D world and a 2D illustrated map of the IISc Bengaluru campus, made **entirely in code from open data, no image or model assets** (OpenStreetMap geometry → procedural three.js). The look target is "peak three.js with no assets": a painterly, Ghibli-like illustrated world (soft pastel palette, warm light, toon-ish shading with gentle outlines, a paper-like sky, lots of trees: IISc is a forest campus). Friendly, calm, accurate. Not a generic grey GIS extrude, not "claudey" gradients-and-glass UI.

**Accuracy matters as much as looks**: building positions, footprints and names come from OSM; landmark buildings are modelled after real photos (see `ref/`). Never invent buildings or move them.

Static site, no build step, ES modules, three.js **0.187.0** from `node_modules` via the importmap in `index.html`. Must run on a mid-range phone: instancing, merged geometry, no per-frame allocations, pixel ratio capped at 2.

## Files and owners

| Path | Owner | Exports / does |
| --- | --- | --- |
| `tools/campus.mjs`, `tools/lib/*` → `campuses/<id>/campus.json` | data | the data pipeline of a pack: `new`, `fetch`, `build`, `validate`, `check` (PACKS.md). `build`: `raw/` OSM (+Overture fill) + `overrides.json` + the pack's `data.mjs` → schema below |
| `src/palette.js` | look | shared colours (every module imports colours from here, never hard-codes) |
| `src/world3d/scene.js` | look | `createWorld(container, data) → world` (renderer, camera, controls, light, sky, fog, post, ground, picking, animation loop) |
| `src/world3d/ground.js` | look | `buildGround(data, ctx) → Group`: ground plane, campus boundary, landuse fills, roads, footpaths, steps, context roads outside campus |
| `src/world3d/buildings.js` | buildings | `buildBuildings(data, ctx) → Group`: every building except those in `ctx.skipIds`; roofs, windows, colours by kind |
| `src/world3d/landmarks.js`, `src/world3d/landmarks/kit.js`, `campuses/<id>/landmarks/` | landmarks | `loadLandmarks()`, `claimedIds(data) → string[]` and `buildLandmarks(data, ctx) → Group`: the campus pack's bespoke procedural models of its iconic buildings (PACKS.md, "Landmark modules"), placed exactly on their OSM footprints; the engine keeps the toolkit and the loader |
| `src/world3d/nature.js` | nature | `buildNature(data, ctx) → Group`: instanced trees (OSM trees + woods/gardens/parks filled procedurally, roadside avenues), shrubs, lawns detail, water, fountains, small life (birds, swaying) |
| `src/world3d/tier.js` | integrator | `detectDevice()`, `TIERS`, `isTier`, `tierRank`: which detail tier a device starts on and what each tier draws (see "Detail tiers as built") |
| `src/world3d/props.js`, `src/world3d/props/*` | props | `claimedIds(data)`, `buildProps(data, ctx) → Group`: street furniture, gates, wall piers, water towers, kiosks, flagpole (4 draw calls; lazy, after the first frame) |
| `src/world3d/life.js`, `src/world3d/life/*` | life | `buildLife(data, ctx, { defer }) → Group`: walkers, cyclists, Transvahan shuttles, dogs, groups (5 draw calls; lazy, after the first frame; not on low) |
| `src/world3d/labels.js` | ui | `createLabels3D(world, data, host)`: place names over the 3D world (DOM), pins for non-building selections |
| `src/map2d/map2d.js` | map2d | `createMap2D(container, data) → map2d`: illustrated 2D map (SVG or canvas) in the same palette |
| `index.html`, `src/main.js`, `src/shell.js`, `src/ui/*`, `styles.css` | ui | app shell: view switch 3D/2D, search, info card, legend, mobile layout, URL state; `startCampusMap({ dataUrl, plugins })` (shell.js) with the plugin hooks listed at its top |
| `dev/*.html` | each module | stand-alone test pages (props, life) |
| `tools/shot.mjs` | shared | headless screenshot + console check (see below). Don't edit unless broken |

Walking directions (`src/route`, `src/nav`), walk mode (`src/walk`) and floor plans (`src/floors`, `src/indoor`, the 3D cutaway) live in the **iisc-campus-app** repo and plug into the shell through `startCampusMap({ plugins })`. The map knows nothing about them.

Agents only edit the files they own. If you need something from another module, code against the interface here and note the request in your final report. Small fixes in `src/shell.js` wiring are allowed for anyone, but keep them minimal.

## Coordinates

`campuses/<id>/campus.json` is in **local metres**: `x` = east, `y` = north, origin at the centre of the campus outline's extent (`meta.origin` lat/lon). In three.js: **`X = x`, `Y = up`, `Z = -y`**. 1 unit = 1 m. Ground is flat at Y = 0 (the campus is nearly flat). The campus bbox is `meta.bbox` (IISc ≈ x −760…760, y −950…950).

Helpers on `ctx`: `ctx.to3(x, y, h = 0) → THREE.Vector3`, `ctx.shape(ring, holes) → THREE.Shape` (already maps y → shape y such that `rotateX(-PI/2)` puts it on the ground in the right orientation).

## `campuses/<id>/campus.json` schema

```js
{
  meta: { name, osmRelation | osmWay, origin: {lat, lon}, metresPerDegree: {x, y}, bbox: [minx, miny, maxx, maxy], sources, attribution, version },
  boundary: [ ring, ... ],              // campus outer rings, ring = [[x,y], ...] CCW, not closed
  buildings: [{ id: 'w123' | 'r456', name|null, kind: 'academic'|'residential'|'hall'|'amenity'|'admin'|'utility'|'other',
                height, levels, heightSource: 'osm-height'|'osm-levels'|'overture'|'estimate'|'default',
                roof: osm roof:shape|null, footprint: ring (CCW), holes: [ring (CW)], centroid: [x,y], tags: {...},
                source?: 'osm'|'overture'|'manual' }],
  roads:  [{ id, kind: osm highway value, name|null, width (m), line: [[x,y], ...] }],
  areas:  [{ id, kind: 'grass'|'wood'|'garden'|'park'|'pitch'|'playground'|'water'|'fountain'|'parking'|'construction'|'residential'|'commercial'|'scrub',
             name|null, ring, holes }],
  trees:  [[x,y], [x,y,{species,genus,leaf_type...}], ...],  // mapped single trees; OSM tree tags as a 3rd element when the pack keeps them (osm.styleTags)
  pois:   [{ id, kind (amenity/leisure/... value), name|null, at: [x,y] }],
  context: { roads: [...same as roads], areas: [...same as areas] }   // outside the campus
}
```

Fields may be **added**; existing meanings must not change.

## Runtime wiring (`src/shell.js`)

```js
const data = await (await fetch('campuses/iisc/campus.json')).json();
const device = detectDevice();                    // tier.js: start tier, weak device → open on 2D
// the 3D view is built only when it is wanted (at once when the page opens on it):
const world = await createWorld(el3d, data, { tier, auto, why });   // scene.js; world.ctx = { THREE, palette, to3, shape, skipIds, quality, … }
world.ctx.skipIds = new Set([...landmarkClaimedIds(data), ...propsClaimedIds(data)]);
world.add(buildGround(data, world.ctx));
world.add(buildNature(data, world.ctx));
world.add(buildBuildings(data, world.ctx));
world.add(buildLandmarks(data, world.ctx));
world.ready();                                    // fits camera, starts loop, sets window.__ready = true after first frame
// after the first frame: buildProps, buildLife (not on low), the 3D labels
// plugins (iisc-campus-app): setup(app) once the data is in, start(query) after the first view
const map = createMap2D(el2d, data);              // when the 2D view is first shown
```

`world` API: `add(obj)`, `ready()`, `flyTo(x, y, {dist})`, `highlight(buildingId|null)`, `on('select', (buildingId|null) => …)`, `on('tier', fn(tier))`, `onFrame(fn(dt, t))`, `setQuality('low'|'medium'|'high')`, `resize()`, `stats()`, `ctx`.
Picking: any mesh whose `userData.buildingId` is set (instanced meshes: `userData.buildingIds[instanceId]`) is clickable. Buildings and landmarks must set it.

`world.stats()` → `{ tier, why, auto, calls, triangles, shadowCalls, programs, frameMs, fps, cpuMs, dpr, shadows, outline, msaa, probeMs }`: draw calls and triangles of the last frame, median frame interval and frame-function CPU time over the last ~120 frames, the pixel ratio in use, and what decided the tier.

`map2d` API: `flyTo(x, y, zoom)`, `highlight(buildingId|null)`, `on('select', fn)`, `resize()`. Sets `window.__ready = true` when drawn if it is the visible view.

`window.app` (for tests and plugins): see the header of `src/shell.js`. Plugins add card buttons with `ui.onAction(name, fn(entry), { label, icon, available })` and round buttons with `ui.addControl({ name, icon, label, onClick, only3d, help })`.

The app's features (in iisc-campus-app): Floors on the card (the 3D building cut at that floor), Directions (a panel in the card's place, the route drawn in whichever view is up), Walk mode (a button in 3D, "Walk here" on the card). The shell turns the selection glow off while a plugin's `noGlow()` says so.

URL: `index.html?view=3d|2d&b=<buildingId>&cam=<preset>`; `&only=<module>[,<module>…]` loads just the ground and those modules with no UI, for a quick test (`ground|buildings|landmarks|nature|props|life`). More in "Additions" below.

## Checking your work

```sh
node tools/shot.mjs "index.html?view=3d" .shots/<you>-1.png           # desktop 1400x900
node tools/shot.mjs "index.html?view=3d&b=w123" .shots/<you>-2.png    # flown to a building
node tools/shot.mjs "index.html?view=2d" .shots/<you>-m.png --mobile  # phone 390x844
node tools/shot.mjs "index.html?view=3d" x.png --eval="world.flyTo(160,-440,{dist:250})"
```

It uses SwiftShader (software WebGL): slow but faithful. Exit code 1 means a console error or exception: fix those. **Look at your screenshots** (Read the PNG) and iterate on the look; judge it like an illustrator would. Keep shots in `.shots/` (git-ignored), prefixed with your name.

Reference material: `ref/landmarks.md` (architectural notes of key buildings, from photos) and `ref/maps.md` (the existing IISc maps and where to find them). The maps and photos themselves are not in the repo: they are not openly licensed.

## Rules

- No external image, texture, font, model or HDR files in the 3D world or the 2D map. Textures, if any, are generated in code (canvas or shader).
- The one place for real photos is the info card: `data/photos.json` (place id → list of `{ src, w, h, caption, year, author, license, source }`) and `data/photos/*.webp` (at most 640 px on the long side). Only openly licensed photos (CC0, CC BY, CC BY-SA), each credited in the card with author, licence and a link to its source page. They load only when a card with photos opens. Official IISc maps and photos are not openly licensed: use them as facts, never ship them.
- No new npm dependencies without a strong reason (three addons are fine).
- Performance budget: under ~150 draw calls on the default view; trees and repeated items instanced.
- Every module must work if another module is still a stub.
- OSM attribution stays visible in the UI.

## Additions after integration

- `ctx` also has: `material(colour, opts)` (shared toon material, see the header of `scene.js`), `uniforms.uTime`, `onFrame(fn)`, `sunDir`, `merge`, `gradientMap`, `data`, `camera`, `controls`, `wake()` (full frame rate now: call it when something changes what is drawn while the camera is still), `invalidateShadows()` (redraw the cached shadow map after adding casters late), `naturePlaced` (the tree placement from the worker, `nature/place-async.js`).
- `world` also has `addAsync(obj)` (add a group after the first frame, its new shaders compiled first) and `cutawayId` (the building `floors3d.js` has cut away, or null). `palette.fixer` holds the critic pass's calmer colours (hoarding, tank, forecourt, auditorium stone).
- Shadows: `world.add()` sets cast/receive on every mesh; override with `userData.shadow = false | 'receive'`. Moving things set `false` (the shadow map is cached).
- Flat ground decals from other modules sit at Y >= 0.25 (ground.js paints at Y 0.02-0.2 without depth writes).
- `world` also has `preset('overview'|'main'|'top')`, `getView() -> {x, y, dist, azimuth, polar}`, `setActive(bool)` (pauses the loop while 3D is hidden), `stats()`. `flyTo` takes `{dist, azimuth, polar, duration, immediate}`; azimuth 0 = camera south of the target, PI = north.
- `map2d` also has `getView()`/`view() -> {x, y, zoom}` (zoom = px per metre), `fit()`, `on('move')`, `drawn` (promise), `colourBy('use' | 'era')` (buildings by use, the default, or by generation), `highlightGroup(ids | null)` (a use from the map key: the rest veiled), `markers([{ id, at, icon }] | null)`.
- `world.highlight()` also takes a list of building ids (a use from the map key glows them all); `labels3d.markers(list)` draws the key's place markers in 3D.
- The map key (`src/ui/key.js`, opened by the list button above the compass): colours by use or era, a row per use (tap: highlighted in both views, listed), places (food, ATMs, toilets, post, parking, bus stops, health) as markers, and an Index tab grouped like the official map's index. `ui.setKey(data, index)` makes it; the shell keeps its state in `state.key`.
- Quality: three tiers, `low` / `medium` / `high` (see "Detail tiers as built" at the end); `?q=low|medium|high` forces one.
- Data: every building has `use` (`academic | office | hall | hostel | housing | food | amenity | bank | guest | club | sports | other`, the map key's categories: an `overrides.json` `use` first, then the pack's own sources (`data.mjs` `use`; IISc reads the official 2019 map's index groups via `map2019` numbers), else name/tags/kind) and academic ones may have `division` (the index's academic divisions). Labels and colours: `src/uses.js`, `palette.use`.
- Data: buildings may carry `short`, `label`, `depts`, `places`, `area`, `note`, `overrideSource`, `overridden`; `source` is `osm`, `overture` or `manual` (a footprint drawn by hand in the pack's `overrides.json` `add`). `heightSource` may be `override` (from the pack's `overrides.json`, counted from photos). `data.labels` is `[{text, at, kind, priority 1-3, id, angle?}]`.
- `building=construction` footprints are drawn as low bare slabs (sites, not finished blocks).
- The Main Building's forecourt (area `w1319188507` and the strip up to the J.N. Tata statue) is kept free of procedural trees in both views.
- URL extras: `&p=<poi/area/road id>`, `&cam=x,y,span`, `&ui=0`, `&nowebgl=1`, `&q=low|medium|high`, `&probe=1` (run the tier probe and pixel-ratio scaling in the headless tool), `&post=0`, `&anim=1`, `&lmdebug=1`, `&bink=0`, `&bgen=1` (paint walls by generation), `&farcity=1` (the far city to the horizon on high; off by default).
- URL, app features (iisc-campus-app): `&floors=<level>` (the floor plans of the `&b=` building, open on that floor), `&from=<me | id | x,y>&to=<id | x,y>[&steps=0]` (walking directions; kept current while open), `&simgps=x,y[&simwalk=1]` (a pretend GPS for testing directions), `&walkmode=<gate | id | x,y[,heading]>` (walk mode, starting there).

## Priority: simple, clean, fast (user direction, 27 Nov)

The user does **not** want ultra-realistic. They want it **simple, clean and fast**, easy on phones and on low-spec, entry-level computers (integrated graphics, 4 GB RAM, budget Android). Detail tiers are welcome. When detail and speed conflict, speed wins; when a detail adds visual noise, drop it.

- **Three tiers**: `low`, `medium`, `high`, chosen automatically at start and adjusted at runtime: `navigator.deviceMemory`, `hardwareConcurrency`, coarse pointer / small screen, the WebGL renderer string (SwiftShader, llvmpipe, Mali-G5x/T8xx, Adreno 5xx/6xx low-end, Intel HD/UHD → low), and a ~2 s frame-time probe that steps down if frames are slow; dynamic resolution (pixel ratio) scaling. `?q=low|medium|high` forces it; a small "Detail: Auto / Low / Medium / High" control lives in the help popover.
- **low**: pixel ratio ≤ 1 (dynamic down to 0.75), no shadows (soft blob/AO decals instead), no screen-space outline pass (or the cheapest possible), trees as the simplest LOD with far fewer instances, no animated life, minimal props, static clouds, fewer labels. Target 30+ fps on a budget phone and on Intel UHD 620; ≤ 60 draw calls; ≤ 150k triangles.
- **medium**: static (render-once) shadows or none, outlines on, moderate trees, light life. ≤ 120 draw calls.
- **high**: everything. ≤ 180 draw calls.
- Load fast: lazy-load optional modules (floors, routes, props, life) with dynamic `import()` when first needed or after the first frame; first frame of the 3D view within ~2 s on a mid phone; if WebGL is missing or the device is very weak, default to the 2D map.
- Measure, don't guess: `tools/shot.mjs` supports `--cpu=<n>` (CDP CPU throttling) and `--eval` to read `world.stats()` (draw calls, triangles, frame time).

## Detail tiers as built (integrator, 28 Nov)

The start tier comes from `detectDevice()` in `src/world3d/tier.js`; the Detail control in the help (Auto / Low / Medium / High, kept in this browser) or `&q=` overrides it. On Auto, `scene.js` times about 2 s of frames after the start and steps down a tier while the median frame is over 36 ms (a frame counts as at most 500 ms, so one hitch does not move it and a device whose frames all take longer still steps down), then scales the pixel ratio between the tier's floor and cap (down when frames average over 40 ms, up under 21 ms). Choosing Low / Medium / High stops the probe and the pixel-ratio scaling. Shading, shadows, trees, props and life follow a tier change live; buildings, landmarks and the city keep the detail of the tier the 3D view was built at, so raising the detail above it asks for a reload. A device with no WebGL 2, software WebGL or about 1 GB of memory opens on the 2D map (`&only=` module tests always open in 3D).

| | low | medium | high |
| --- | --- | --- | --- |
| Picked for | software WebGL, entry-level GPUs (Mali-400/T6xx-T8xx/G5x, Adreno up to 619, PowerVR, Intel HD/UHD), 4 GB memory or less, 2 cores, phones with no sign of a fast GPU | mid GPUs (Iris, Mali-G6x/G7x, Adreno 62x and up, Radeon integrated), 3-4 cores, capable phones (at most medium) | everything else |
| Pixel ratio (cap / dynamic floor) | 1 / 0.75 | 1.5 / 0.8 | 2 / 1 |
| Shadows | none: a soft round shade under each tree and the contact band at building feet | drawn once per view | follow the view |
| Ink outline / MSAA | off / none | on / 2 (none on phones) | on / 4 (none at a pixel ratio of 1.75 or more) |
| Clouds | no banks, only the sky's painted clouds | drifting banks | drifting banks |
| Trees | mapped trees, palms, avenues and 10% of the rest, tiny and mid models only, nothing drawn out of view; a soft canopy blanket over the woods when seen from above (`nature/canopy.js`) | about 60%, simpler models sooner | all, flower petals |
| City outside the wall | none: one painted built-up band along the streets | as low, with a kerb line along the main roads | houses within 1.4 km, thinning and paling over the last 420 m, and street trees in a band 25-70 m outside the wall (`&farcity=1`: houses to 2.25 km, trees everywhere) |
| Buildings | no rooftop tanks | everything | everything |
| Landmarks | no small ornaments; panels, arch rings and lettering as flat faces | everything | everything |
| Props | gates, towers, kiosks within 800 m; small furniture only in walk mode (no parked vehicles, every other lamp) | the first half of the furniture, within 600 m | all, within 900 m |
| Campus life | none (not loaded) | 40% | all |
| Other | one label level fewer close in; drawn straight to the screen when the session starts on low (no post pass; the paper grain is a CSS overlay); 10 frames a second once the view is still | 30 frames a second once the view is still | as medium |

Measured with `tools/shot.mjs --cpu=4` (headless Chrome, SwiftShader software GL) at the opening overview, `world.stats()` 6 s after the first frame. Draw calls and triangles are exact; frame times under software GL are only indicative.

| Tier | Screen | Draw calls | Triangles | Shadow pass calls | JS per frame (median) | First 3D frame |
| --- | --- | --- | --- | --- | --- | --- |
| low | desktop 1400x900 | 31 | 144k | 0 | 2.1 ms | 6.1 s |
| low | phone 390x844 | 30 | 133k | 0 | 7.2 ms | 5.4 s |
| medium | desktop | 58 | 650k | 100 (once per view) | n/a (frames over 1 s) | 7.0 s |
| medium | phone | 52 | 658k | 89 (once per view) | 17.5 ms | 7.5 s |
| high | desktop | 59 | 816k | 101 (when the view moves) | 7.4 ms | 5.5 s |
| high | phone | 54 | 823k | 92 (when the view moves) | 9.1 ms | 5.9 s |

Walk mode on low (street level at the Main Building, props shown): 37 calls, 176k triangles. Before this pass the low overview was 36 calls / 274k triangles and high 63 calls / 1.40M.

On every tier: no AC units on roofs, solar rows only where OSM tags them, and building sites are a bare-earth pad with a low slab and a site cabin (no frames, formwork, starter bars or cranes). Every frame is capped at 60 a second.

After the critic fixes (29 Nov), same method; JS per frame now counts every frame drawn (also those held back while the view is still), and the first 3D frame is `window.__timing.frame1`:

| Tier | Screen | Draw calls | Triangles | Shadow pass calls | Programs | JS per frame (median) | First 3D frame |
| --- | --- | --- | --- | --- | --- | --- | --- |
| low | desktop 1400x900 | 31 | 149k | 0 | 13 | 0.9 ms | 1.5 s |
| low | phone 390x844 | 29 | 139k | 0 | 13 | 0.5 ms | 1.5 s |
| medium | desktop | 55 | 469k | 94 (once per view) | 23 | 2.6 ms | 1.6 s |
| medium | phone | 46 | 467k | 82 (once per view) | 23 | 1.8 ms | 1.6 s |
| high | desktop | 61 | 726k | 101 (when the view moves) | 27 | 3.0 ms | 1.8 s |
| high | phone | 51 | 710k | 87 (when the view moves) | 27 | 2.7 ms | 1.7 s |
