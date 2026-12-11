# Building models under review: evidence

Models in `campuses/iisc/models/`, not in the map yet. Open them alone with the engine's `dev/model.html?m=<model>` (or the list in `?changes=1`). Coordinates are `campus.json` metres (x east, y north).

Marks: **[looked]** seen in a picture we may not copy (Google Maps visitor photos, Google satellite, a video tour); used to understand the building, nothing traced or kept, the pictures deleted after. **[measured]** from an openly licensed dataset. **[osm]** from the OSM footprint or tags. **[text]** from a written source. **[guess]** an estimate.

The models are drawn by hand in code from these notes, in the map's simple style. Nothing from Google is published here.

## New Boys Hostel (NBH), `w314078092`, `models/nbh.js`

- Outline: the OSM footprint, 56 corners, about 89 × 79 m. **[osm]**
- Height: Google Open Buildings 2.5D Temporal (2023, CC BY 4.0) median 22.5 m, p90 26 m, 81% of the footprint seen: 7 storeys of 3.1 m. OSM: 8 levels, 20 m. **[measured]**
- Walls: warm cream plaster; stair and lift towers clad full height in grey granite slabs; granite ground floor and low spandrels; rows of recessed balconies with steel railings; small square vents. **[looked]** (visitor photos, video tours 2021 and 2024)
- Inside: open-gallery courtyards with trees, terracotta paving and round planters. One courtyard, about 15 × 14 m, at (−316…−301.5, −479.5…−466). **[looked]** (aerial, video) **[guess]** for its exact size
- Entrance court on the north, between the two front wings (−305…−279, −458…−444): broad granite steps up to a raised plaza under a big white concrete pergola on piers banded grey and cream; a stone-clad block with lattice doors and the "Men's Hostel" plaque (inaugurated by Dr A. P. J. Abdul Kalam). **[looked]**
- Roofs: flat, weathered terracotta, solar panel rows, yellow water tanks on the towers. **[looked]** (aerial)
- Parts OSM leaves out, added from the aerial (geo-reference `overlay.py`, ±3 m): the west half of the north-east wing, the low east wing with a ribbed sloping roof along the middle block (about 7 × 44 m, 4 storeys), and the full pergola court; OSM's 0.2 m joint west of the court widened to the real link. **[looked]**
- Not yet modelled: the stilt passage through the ground floor, the second courtyard, the stone entrance block.

## Sarvam Complex, `w700366989`, `models/sarvam.js`

- Outline: the OSM footprint, a square of about 25 m turned to run NNE; matches the aerial roof to within a couple of metres. **[osm]** **[looked]**
- Height: Open Buildings 2.5D median 4 m, p90 5.5 m, but trees hide 57% of it, so weak. OSM: 2 levels. Modelled as mostly one storey, with one upper room at the NNE end ("Sarvam hall above juice centre", iisc.ac.in locations). **[measured]** **[text]** **[guess]** for which end
- Uses: shops (Xerox, stores, pharmacy, juice, bakery, tailor, laundry) and a shared dining hall with four kitchens. IISc tenders: commercial spaces RFP (2019), night canteen (2022). Opened 2019 (IISc Connect, "Food for thought"). **[text]**
- Look: buff plaster on a low plinth; red tile terrace with a low wall coped in black granite; the shop row behind a colonnade of round peach columns; deep stepped concrete sunshades; a gabled porch at the entrance; food court inside with orange ceiling beams. **[looked]** (visitor photos, a 2022 video tour)
- Roof from above: tan flat roof on the WNW half, a raised pale strip in the middle (the food court, clerestory glass), a terracotta strip with five round skylights over the shop row on the ESE side. **[looked]** (aerial)
- Which side the porch is on is a **[guess]** (SSW). The aerial shows a small projection on the WNW face, towards its NNE half, that may be the real porch. **[looked]**
- Shop No. 1 at the NNE end of the colonnade is the Campus Xerox Centre (its board: "Shop No. 1, Sarvam Complex"); its side wall is rough grey granite block masonry. **[looked]** (visitor photos) **[osm]** (`n6654828302`)
- Joined to the NNE end, a small block (about 7 × 10 m) of granite masonry with a flat orange-red roof, not in OSM: the Amul kiosk (red sign, yellow band, white counter, freezers) and shuttered units; beside it a hatched strip on the aerial, read as a stair up to the upper hall. **[looked]** (aerial, visitor photos) **[guess]** for its size and the stair.
- Across a lane on the ESE, two small single shops, the laundry (`w700366990`) and Frank Ross Pharma (`w700366991`), each with one front facing Sarvam; Open Buildings median 5 m. **[osm]** **[measured]** **[text]** (the user: "laundry and pharmacy") **[guess]** for which is the laundry and the sign colours.
- Side steps from the colonnade's SSW end, the way to the C and D messes. **[text]** (the user) **[guess]** for where exactly.
- Grounds: the terrace's low red wall coped in black granite, then on the WNW a grey paver path with a kerb, black lamp posts and lawn. **[looked]**
- To the NW, an open clearing of red earth (about 17 × 14 m on the aerial, with an OSM bench `n6654828312`): the sheet-roofed shelter with red benches on cast-iron legs, a curved red-brick path and stone slab benches. **[looked]** **[osm]** **[guess]** for where in the clearing.
- The two red pyramid-roofed gazebos with red benches stand under the trees to the north, at OSM's two shelters (`n11530125134`, `n11530125135`); the aerial shows only canopy there. **[osm]** **[looked]** (visitor photos)
- The tall fluted mushroom water tank is not where OSM's point (`n6654828313`, at (−371, −341)) puts it: the aerial shows its round top, about 13 m across with a white rim, on its own clearing by Hostel Road at about (−250, −413). Height 19 m is a **[guess]**. **[looked]** (aerial, visitor photo) — an OSM fix for `upstream.md` only once someone confirms it on the ground.
- The trees are a pattern over the whole frame, kept off the open places: not surveyed.

## The hostels round Sarvam (added 2026-12-11)

Nine blocks, built from shared parts in `models/parts.js` (walls with window bays, open galleries round a court, balcony floors, roofs, trees). Sources shared by all of them:

- Outlines: the map's own (`campus.json`, from OSM unless said). **[osm]**
- The aerial: Google satellite through geo-reference (Aleph), with the map's outlines and a 10 m grid drawn over it locally. Imagery and outlines sit about 2 to 3 m apart. Looked at, nothing traced, files deleted. **[looked]**
- Heights: Google Open Buildings 2.5D Temporal (2023, CC BY 4.0), `heights.py`. Under these trees it sees little of the old blocks, so their storeys lean on OSM and the videos. **[measured]**
- Videos (looked at through contact sheets, files deleted): "IISc Hostel & Room Tour ft. Rohini Hostel" (youtube 9F1yLvPTJZc, 2022); "IISC HOSTELS | U BLOCK" (DoZbxB8HpCA, 2021); "IISc hostel room tour - New girls hostel" (Om391bVFRwk, 2021); "IISc Hostel Room Tour - Jindal/BPCL" (lZc-2p61Zkw, 2021); "Vlog-03: Complete Hostel Tour at IISc" (H5tte7bdNpw). **[looked]**
- The trees round every block are a pattern, not surveyed.

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `ashwini.js` | Ashwini (LA), `w700366985` | 2 storeys. OSM height 8 m; Open Buildings 4.5 m with 17% seen (weak) | Aerial: the south ring's round court, about 11 m across, in a flat terracotta roof. Video (Vlog-03): white plaster, the name over a stepped doorway with steel rails, round columns | The north ring's court (under trees), the gallery round each court, the door's side (west, towards Sarvam) |
| `bharani.js` | Bharani (LB), `w346811791` | 2 storeys. Open Buildings 4.5 m, 33% seen | Aerial: both round courts, about 13 m across, lawn inside, terracotta roof, paving at the link's east side | Gallery and columns as at Ashwini; white plaster (same family) |
| `krithika.js` | Krithika (LK), `w700366986` | 2 storeys. Open Buildings 4 m, 57% seen | Aerial: a curved flat roof, terracotta and tan, opening east | White plaster; window bays on both sides; the door's place |
| `mrigasira.js` | Mrigasira (LM), `w51188043` | 2 storeys (OSM levels). Open Buildings 4 m, 24% seen | Aerial: patches of flat terracotta roof on a Y of three wings | Walls, windows and door: nothing of its faces was seen |
| `rohini.js` | Rohini (LR), `w346811781` | 3 storeys (video: stone ground floor, two white floors). Open Buildings 4.5 m, 35% seen: weak | Video: gateway of grey granite block masonry with a blue ROHINI board; masonry ground floor with small square openings; white floors above on round white columns; red-tile courts; a round stepped court. A plan board on its wall ("Rohini Ladies Hostel"): rooms in a grid round several small courts. Aerial: the round court, about 12 m, near the middle | Where the three small courts are (the board was too blurred to place them; put where the aerial shows gaps). The gate's place across the forecourt |
| `nblock.js` | N-Block, `w50978306` | 2 storeys. Open Buildings 5 m, 35% seen. The map had a 3-storey estimate | Aerial: a Y of three wings, a stretch of flat terracotta roof | Wall colour (the yellow-cream of U Block), windows, door |
| `ublock.js` | U Block, `x_ublock` | 3 storeys (video) | Video: yellow-cream plaster, small square windows in grey concrete frames, a curved stair wall with a ladder, concrete beams overhead, cycles along the wall | Its plan: no OSM outline (traced from the 2016 official map, good to about 10 m) and nothing visible from the air. Where the stairs stand |
| `ngh.js` | New Girls Hostel, `w314078500` | 6 storeys of 3.2 m. Open Buildings 19.5 m (p90 25.5), 78% seen; OSM 6 levels, 20 m | Video: a balcony per room, terracotta floor tiles, dark steel railings, dark window frames, cream walls. Aerial: terracotta roofs, pale parapets, solar panel rows, a square court of trees in the middle block (not in OSM), a gridded canopy over the north notch, a lawn to the west | The ground floor's look, which short faces are stair towers, the canopy's height |
| `jindal.js` | Jindal Hostel, `r17743523` | 3 storeys (OSM height 10 m) | Aerial: matches the OSM outline and its four courts; flat tan roofs with pale parapets. Opened 2019 as the Dr Sitaram Jindal ladies' block (iisc.ac.in events page). **[text]** | Faces drawn as plain window bays (the room video shows small balconies) |

Not modelled yet, and why:

- BPCL Hostel (`w1037791889`): its OSM outline is a plain 68 × 42 m rectangle, but the aerial shows a scatter of small stepped blocks under trees. Open Buildings sees 9% of it. Drawn in the third round as six separate blocks (`bpcl.js`); it still needs a real outline from a walk or a clearer picture.
- R-Block, Kaveri, Ramanujan, C Block, Mess C and D, the tall block west of Kaveri (`w1263542130`, 17.5 m, 5 storeys measured): no pictures of their faces found yet.

## Guest houses, the sports side and round Janata Bazaar (added 2026-12-11, second round)

Eight more models on the same parts. The aerial was looked at the same way (outlines and a 10 m grid drawn over it locally, files deleted). **Heights in this round are not measured yet**: the Open Buildings run needs the OSM lookup server, which was down all session, so storeys below are OSM values or guesses. Run `heights.py` on these ids before accepting them.

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `centenary.js` | Centenary Visitors House, `w346807867` | 4 storeys (visitor photo) | Google Maps visitor photos (2023, looked at, not kept): salmon-peach plaster, four storeys, stair towers above the roof with slit openings, recessed balconies with brown railings beside dark windows, a low entrance block with broad steps and a canopy, globe lamps. Aerial: matches the OSM outline; flat tan roofs, pale parapets | Where the eight stair towers stand; that the entrance is the north end of the middle wing |
| `postdoc.js`, `postdoc2.js` | Postdoc Blocks, `w1293934460`, `w1293934461` | 9 storeys of 3.1 m, from OSM height 28 m | Aerial: three stepped blocks each, leaning far over (so tall), pale roofs with solar panels, long white fin walls, dark glazed west faces | The faces: window bands and balcony slabs on every long side, fins on the short ones |
| `mgh.js` | Main Guest House, `r16170559` | 2 storeys (guess) | Aerial: matches the OSM outline and its lawn court; flat concrete roofs, a red-tiled terrace at the south-west, a small hipped terracotta roof on the east of the south block | Cream walls, window bays, that the hipped roof is the porch |
| `jvh.js` | Jawahar Visitors House, `w346876258` | 2 storeys (guess) | Aerial: a stepped block of flat tan roofs round two small courts, a narrow wing south. The OSM outline is a loose box, so the plan is redrawn from the aerial, good to about 3 m | Cream walls, window bays, the door on the north face |
| `pd.js` | Post Doctoral (PD) Block, `w346876430` | 3 storeys, 2 on the west wing (guess) | Aerial: a main block with a white roof at the north and terracotta south of it, a low west wing. The OSM outline is twice the building, so the plan is redrawn, good to about 3 m | Walls, windows, door |
| `janata.js` | Janata Bazaar, `w346807644` | 1 storey (guess) | Aerial: a square tan flat roof round a small court | Shop fronts with shutters on two sides, cream walls |
| `neuro.js` | Centre for Neuroscience, `w37948000` | 3 storeys, 2 on the old wing (guess) | Aerial: white-roofed blocks round a court of trees, an older terracotta-roofed wing at the north-west. The OSM outline is a loose box, so the plan is redrawn, good to about 3 m | Pale walls, window bays, door on the south |

Outline fixes these point to (for `overrides.json` or `upstream.md` once someone confirms on the ground): Jawahar Visitors House, PD Block and the Centre for Neuroscience are all drawn much larger in OSM than they are.

Not modelled, and why:

- Gymkhana (`w1570323574`) and the hall east of it (`w1570323575`): the aerial shows bare slabs and reinforcement, both under construction. Worth modelling when there is a building to look at.
- P Block, Shopping Plaza and the staff houses: done in the third round, below.
- The sports grounds themselves (cricket, football, hockey, tennis) are areas in the map, not buildings.

## The rest of the named buildings (added 2026-12-11, third round)

Every other named building in the map, area by area. Same method: the aerial was looked at with the map's outlines and a 10 m grid drawn over it locally, nothing traced, files deleted. So for every model here **the plan and roof are seen; walls, windows, doors and most storey counts are assumed**, and no face of any of these buildings has been seen. **Heights are not measured** (the OSM lookup server was down all session): storeys are OSM values where the table says so, otherwise guesses from shadows or the map's own estimate. Run `heights.py` on these ids, and look at a photo of each face, before accepting one.

"Plan redrawn" means the OSM outline did not match the roofs, so the model draws its own plan, good to about 3 m; those outlines are listed under each table for `overrides.json` or `upstream.md` once someone confirms on the ground.

### Physics, Chemistry and the north-east

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `physics.js` (redone in the fourth round, below) | Department of Physics, `w696136986` | 4 storeys (guess) | Plan redrawn: three wings (south-west, south-east, east) round a lawn, cream flat roofs, solar panels | Cream walls, window bays, doors |
| `chep.js` | Centre for High Energy Physics, `w696136985` | 3 storeys (guess) | Plan redrawn: a west and a north wing meeting at a round hub | Walls, windows, door |
| `chemsci.js` (redone in the fourth round, below) | Chemical Sciences Building, `r9675593` | 4 storeys (guess) | OSM outline with three courts; tan roofs, a hipped tile pavilion, white frames on the terraces | Tan walls, window bays, doors |
| `biosci.js` (redone in the fourth round, below) | Biological Sciences Building, `w398078191` | 4 storeys (guess) | OSM outline; five light wells, solar slabs, one white roof part | Walls, window bays, doors |
| `cense.js` (redone in the fourth round, below) | Centre for Nano Science and Engineering, `w398078187` | 4 storeys (guess) | OSM outline; white roof with plant boxes | Pale modern walls, window bands |
| `censehall.js` | CeNSE seminar hall, `w1305179040` | 1 tall storey (guess) | Plan redrawn: only the east half of the outline is roof | Walls, door |
| `ece.js` (redone in the fourth round, below) | Electrical Communication Engineering, `w37947999` | 2 storeys (guess) | OSM outline (E shape); white roof, solar panels | Walls, window bays, door |
| `mplab.js` | Microelectronics lab, `w749179605` | 3 storeys (guess) | OSM outline; flat roof | Walls, window bays |
| `plaza.js` | Shopping Plaza, `oa0e01e4d55` | 1 storey (guess) | Flat roof with a long glass skylight ridge | Shop fronts, walls |

Outlines that look wrong: Physics and High Energy Physics (loose rings), CeNSE seminar hall (twice the roof).

### Aerospace and NIAS

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `aerospace.js` (redone in the fourth round, below) | Department of Aerospace Engineering, `w358378471` | halls 10 m eaves, blocks 3 storeys (guesses; the map's 16 m is one override for the whole outline) | Plan redrawn as four parts: two hangar halls under tan sheet roofs folded along a diagonal ridge, a south block of flat concrete roofs round two narrow courts, a north block turned about 25° with a white roof at its west end | All heights, grey hall walls, cream blocks, windows, doors |
| `aero-hangar.js` | Hangar, `w93587580` | shed, 5 m eaves (guess) | Tan sheet roof with a north-south ridge, west half under trees; plan redrawn as a box | The hidden west edge, grey walls, door on the south end |
| `lsal.js` | Low Speed Aerodynamics Lab, `w351346160` | shed, 8 m eaves (guess) | OSM outline matches a tan sheet roof with a ridge along its length | Grey walls, high windows, door |
| `tsfl.js` | Turbulent Shear Flow lab, `w351346161` | shed, 8 m eaves, low ends 5 m (guess) | OSM outline matches tan sheet roofs: one big roof, a lower strip either side of a recess | One ridge across the short way, walls, door |
| `hypersonic.js` | Hypersonic and Shock Wave lab, `w696136979` | shed, 8 m eaves (guess) | OSM outline matches a tan sheet roof with an east-west ridge, two rows of four vents, a porch on the south side | Grey walls, high windows, porch shape |
| `vaayu-vihar.js` | Vaayu Vihar Canteen, `w1314362194` | 1 storey (guess) | A round pale conical roof about 19 m across; plan redrawn as a circle | Cream walls, band of openings, door on the south |
| `nias.js` | NIAS main building, `x_nias_main` | 2 storeys (guess) | Plan redrawn: main block with a pale flat roof, three long vaulted rooflights and a tiled edge; a north wing round a lawn; a small tile-roofed entrance pavilion on the west | Cream walls, window bays, that the north wing belongs to it |
| `nias-aud.js` | JRD Tata Auditorium, NIAS, `x_nias_aud` | hall, about 8.4 m (guess) | Plan redrawn as a 32 × 27 m box: tile round the roof edge, solar panels over the middle | Walls, door on the south; the roof is drawn flat |
| `nias-guest.js` | NIAS Guest House, `x_nias_guest` | 2 storeys (guess) | Outline matches a 120 × 13 m bar: flat roof edged with tile, solar on the western 50 m, roof huts on the east | Cream walls, window bays, door on the north |

Outlines that look wrong: Hangar (about 8 m too far west), Aerospace (one loose ring round several buildings, its southern tab is trees and paving), Vaayu Vihar (a rectangle; the building is round and fills only its north-east half), NIAS main (about 15 m too far west and half the size, the north wing has no outline), JRD Tata Auditorium (reaches 13 m too far north and west, 8 m short on the east).

### The west: residences, Aryabhatta, the schools

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `nhc1.js` | New Hostel Complex, Block 1, `w37931111` | 5 storeys of 3.1 m (OSM height 15 m) | Flat terracotta roofs, pale parapets, solar rows, tanks on stair towers, an eight-sided hall at the south-east, a tree court in the west block | Built like `ngh.js` (buff walls, a balcony per room). OSM outline kept: the court and the eight-sided hall are left out |
| `aryabhatta.js` | Aryabhatta Hostel tower, `w1286609386` | 13 storeys of 3.2 m (OSM height 42 m) | A long spine with four slanted wings on the south, as in OSM; pale flat roofs, solar on the wings, a very long shadow | Off-white walls, grey ground floor, window bands between piers (a shell, no balconies) |
| `aryabhata-married.js` | Aryabhata Married Apartments, `w1391861756` | 4 storeys (guess from shadow) | Matches the outline: pale roof nearly covered in solar panels | Walls, window bays |
| `aryabhatta-east.js` | Aryabhatta Hostel, east block, `w1391861757` | 4 storeys (guess from shadow) | Matches the outline: pale flat roof, steps on the south side | Walls, windows, door on the south; solar not drawn |
| `idr.js` | IDR Building, `w1263542131` | 7 storeys of 4.2 m (OSM height 30 m; storey height is a guess) | Matches the OSM box: white roofs, solar along the west, a lower grey roof with a skylight in the middle, plant along the east | Off-white walls, grey ground floor, window bands; the middle is a roof patch, not a court |
| `kv.js` | Kendriya Vidyalaya IISc, `r18765506` | 2 storeys (guess) | Close to the outline and court: a ring of flat terracotta roofs round the playground, a curved concrete-roofed wing at the north-west | Cream walls, window bays; the whole roof is drawn terracotta |
| `faculty-club.js` | Faculty Club, `w50280546` | 2 storeys (guess) | Mostly under trees; flat roofs at the south, west and north-east round a big tree court | Walls, windows, door on the east; the court's size |
| `archives.js` | Archives and Publication Cell, `w50280507` | 2 storeys (guess) | Flat terracotta roofs round a narrow lawn court | Walls, windows, door on the west |
| `staff-quarters.js` | Staff Quarters, `w50524759` | 1 storey, 2 on three larger houses (guess) | A row of about twenty small houses along a lane: some hipped tile roofs, some flat | 19 houses as one box each, sizes rounded, all turned 24° like the lane. Does not use the OSM outline |
| `rblock.js` | R-Block, `w365617349` | 3 storeys (guess) | Only the north arm: a flat terracotta roof and a pergola terrace; the rest is under trees | OSM outline kept for the hidden arms; walls, windows |
| `pblock.js` | P Block, `w700516079` | 3 storeys (guess) | Almost wholly under trees; a few pieces of flat tan roof | OSM outline kept; walls, windows |
| `ghs-n.js`, `ghs-s.js` | Government High School, `w1319188523`, `w1319188524` | 1 storey (map estimate) | Under trees; pieces of terracotta roof | OSM outlines kept; walls, windows, roof drawn flat |
| `studio-apts.js` | Studio Apartments, `x_studio` | 2 storeys (pack estimate) | **Nothing**: the site was bare earth with trenches when the picture was taken | Everything but the outline |

Outlines that look wrong: Staff Quarters (one 145 × 29 m box round about twenty houses), New Hostel Complex Block 1 (6 to 10 m off the roofs in places, lacks the eight-sided hall and the court), Faculty Club and Archives (filled boxes; both have courts), R-Block (the one arm that shows is 3 to 5 m north-east of the outline and wider), Kendriya Vidyalaya (the south-east corner looks like open ground).

### The south-east departments

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `ee.js` (redone in the fourth round, below) | Electrical Engineering, `r8727295` | 2 storeys (map override, counted on a Commons photo) | Quadrangle matches the outline and court: flat terracotta roofs, a white roof on the north wing, solar on the west spine and south block. The wing south of the CSA court is redrawn where the aerial shows it | Buff block-stone walls are from the map's note, not the aerial (faces redone in the fourth round, below) |
| `csa.js` (redone in the fourth round, below) | Computer Science and Automation, `r8727294` | 3 storeys (OSM levels) | North wing matches: west two-thirds under a grey pitched sheet roof, east third flat terracotta. Of the west wing only a narrow strip shows between trees | Walls, windows, door on the court side, the full width of the west wing |
| `mat-eng.js` | Materials Engineering, `w37945490` | 2 storeys, hall 1 tall storey (guess from shadows) | Plan redrawn: wings with flat terracotta roofs round a wooded court, a pale-roofed hall reaching into it, a north-east block with solar | Cream walls, window bays, door on the west |
| `hv.js` | High Voltage Engineering, `w37974512` | hall 12 m eaves (guess from shadow), north wing 2 storeys | Plan redrawn: a hall about 41 × 30 m under a grey hipped sheet roof, a long low wing with terracotta roofs along the north, two small blocks | Cream walls, high window band, tall doors |
| `cbr.js` | Centre for Brain Research, `w1034859476` | 6 storeys (OSM levels); side wings 1 and 2 (guess) | Plan redrawn inside the outline: main block with a roof full of plant, a low north-east terrace wing with a rounded end, a lower dark-roofed block at the north | Pale modern walls, window bays, door on the west |
| `cpdm.js` | Centre for Product Design and Manufacturing, `w398078185` | 1 storey (map override, visitor report) | Matches the outline: a long wing under a hipped red tile roof, an east-west wing with a flat roof, a strip of small roofs on the east | Walls, windows, door |
| `sid.js` | Society for Innovation and Development, `w37974375` | 3 storeys, 2 on the link (guess) | Plan redrawn: a north block with a grey concrete roof, a south block with terracotta roof, solar rows and a small dome, a narrow link | Pale modern walls, doors north and south |
| `entrepreneur.js` | Entrepreneurship Centre, SID, `w37974511` | 4 storeys (OSM levels), read as 3 under the terraces and a 4th in the middle | Matches the outline: terracotta roof terraces round a higher middle | Walls, windows, door on the south |
| `csic.js` | Centre for Scientific and Industrial Consultancy, `w37974425` | west block 3 storeys, hall 8 m walls (guess) | Matches the outline: a west block with a grey flat roof, a wide hall on the east under a ribbed sheet roof | That the hall is the auditorium; walls, door on the west |
| `mgmt.js` | Management Studies, `w37974426` | 2 storeys (guess) | Matches the outline: one long block, flat tan roof inside a pale parapet | Walls, windows, door on the south |
| `icer.js` | Interdisciplinary Centre for Energy Research, `w398078184` | 2 storeys (guess from shadows) | Roughly matches the outline: west wing with terracotta roofs, a middle deck and yard full of plant, east wing with a pale roof | Walls, windows; plant as plain boxes |
| `cst.js` | Centre for Sustainable Technologies, `w37974374` | 2 storeys (guess) | Plan redrawn to the roofs that show, north end only; the rest of the outline is trees and grass | Buff walls; that nothing more is hidden under the trees |
| `post-office.js` | Science Institute Post Office, `w1293934507` | 1 storey (OSM levels) | Almost nothing: under trees, a patch of tan roof | Outline as it is; walls, flat roof; no doorway drawn |
| `prakruti.js` | Prakruti, `o38c3d22032` | 1 storey (guess) | A pale slab or roof about 25 × 15 m in a clearing; roof and paving cannot be told apart | Outline as it is; walls, roof, door on the north |

Outlines that look wrong: Electrical Engineering (the long west strip lies about 10 m south of the real wing, which may belong to CSA), Materials Engineering, SID and High Voltage (loose boxes round separate blocks and yards), CST (the southern 30 m shows no roof), Brain Research (a plain box; a block sticks out about 7 m north of it). CSA's west wing is uncertain (mostly under trees).

### The south-west: hostels, messes, offices

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `nhc2.js` | New Hostel Complex, Block 2, `w37931110` | 4 storeys (OSM levels, height 15 m) | Outline agrees to about 3 m; flat terracotta roofs, pale parapets, solar on most wings; a square tree court in the east part (added); a low eight-sided red-roofed hall at the south-west corner (left as the outline's square corner) | Cream walls, window bays |
| `cblock.js` | C Block, `r17743522` | 3 storeys (OSM height 10 m) | Matches the outline and its three courts; near-white flat roofs, solar on the east and south-west wings | White walls, windows, door on the south |
| `eblock.js` | E-Block, `w696136968` | 2 storeys (OSM levels) | Matches the outline: a 102 × 14 m bar, flat terracotta roof, pale parapets | Cream walls, windows, door on the north |
| `bpcl.js` | BPCL Hostel, `w1037791889` | 3 storeys (OSM height 10 m), 2 on the angled wing (guess) | Mostly under trees: small flat tan roofs, a north-west block, a larger middle block, a wing at 45° between them, three smaller pieces | Plan redrawn as six separate blocks (how they join under the trees is unknown); walls, windows |
| `mess-cd.js` | Mess C and Mess D, `w696136995` | 2 storeys (OSM levels), 3 on the south block (from its shadow) | Outline agrees to about 3 m; a wide low hall with a terracotta roof at the north, a taller south block with solar and tanks; the west strip is an open pergola | Walls, windows; the pergola strip is drawn solid |
| `ramanujan-a.js`, `ramanujan-b.js` | Ramanujan Married Apartments, `r10330218`, `r10330218_1` | 2 storeys (OSM levels) | **Nothing**: only tree crowns | Everything but the outlines |
| `csp.js` | Centre for Society and Policy, `w696136969` | 3 storeys (guess) | Plan redrawn: two wings running north with a narrow tree court between, a south bar, a block stepping out south-east; pale roofs covered in solar | Pale modern walls, windows |
| `ccs.js` | Centre for Contemporary Studies, `w37976778` | 1 tall storey (guess) | A hipped Mangalore-tile roof along the east side of the outline, a short arm west at its north end; the west half is under trees | The model is the two tiled wings, not the outline box; walls, windows |
| `hostel-office.js` | Hostel Office, `w1293934506` | 1 storey (guess) | Fan-shaped outline agrees to about 3 m; dark red tiled roofs, a large pitched one over the middle | Walls, windows; the lower roofs are drawn flat in tile colour |
| `tata-club.js` | Tata Memorial Club, `w346811794` | 1 tall storey (guess) | Plan redrawn: a long north-south hall under a pitched tile roof, a small tiled wing off the south-west corner | Walls, windows |
| `amenities-hall.js` | Amenities Hall, `w346811776` | 1 tall storey, 6 m eaves (guess) | The outline is under trees; its north end touches a hall about 25 × 19 m with a pale green sheet roof and three pairs of ridge vents | **That the green-roofed hall is the Amenities Hall** (the model is drawn there, north-east of the map's point); walls, door |
| `ccmd-a.js`, `ccmd-b.js`, `ccmd-c.js` | Centre for Campus Management and Development, `r9675592`, `r9675592_1`, `r9675592_2` | 1, 2 and 1 tall storey (guesses) | West block: only trees. South block: white flat roof at the west end, terracotta at the east. North block: a shed about 18 × 25 m with a grey pitched sheet roof and a lower annexe | West block: everything. North block is the two sheds, not the outline |
| `ug-office.js` | Undergraduate Office, `w37976779` | 2 storeys (guess) | Pale flat roof over the east half; the west half is under trees | Outline kept; walls, windows |
| `health-centre.js` | Health Centre, `w37976777` | 2 storeys (guess) | **Nothing**: only tree crowns | Everything: a plain box on the outline |
| `sac.js` | Student Amenities Centre, `o8223f46250` | 1 tall storey (guess) | A grey-brown ribbed sheet roof on the outline, turned about 24° | Outline kept; white walls; roof drawn flat |
| `nesara.js` | Nesara, `w407212192` | 1 storey (guess from short shadows) | Pale flat roof over the east 25 m; the rest under trees | Outline kept; walls, door on the east |
| `canara-bank.js`, `sbi.js` | Canara Bank, `w691764378`; State Bank of India, `w1293934498` | 1 storey each (guess) | Grey flat roofs, partly (SBI almost wholly) under trees | Outlines kept; walls, doors on the east |
| `one-more-coffee.js` | One more coffee, `w1319188520` | 1 storey (map estimate) | Low pale structures and paving, no clear single roof | Outline kept; walls, roof |

Not modelled: S-Block (`w50280548`, a loose 80 × 50 m pentagon over woodland, only stair heads show) and the Nuclear Magnetic Resonance Research Centre (`w315316492`, a plot-like trapezoid, only a narrow run of roof shows). Both need an outline first. Kaveri Married Apartments (`w1158225962`) too: inside its outline the aerial shows tree canopy, a path and one small roof, nothing like a four-storey block.

Outlines that look wrong: BPCL Hostel, S-Block and NMR (above), Centre for Society and Policy (a solid block 2 to 8 m off; really a U), Amenities Hall (the green-roofed hall at about x -130..-105, y -255..-236 has no outline), Tata Memorial Club (about 4 m west of the roof, misses the wings), CCMD north block and Contemporary Studies (boxes larger than the roofs), New Hostel Complex Block 2 (lacks the east court and the eight-sided hall). Unconfirmed: the Health Centre may be misplaced (roofs or paving show just east of it), and SAC's roof may run 12 m further south-west.

### The east departments

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `dese.js` | Electronic Systems Engineering, `r9722962` | 3 storeys (OSM height 10 m) | Roof matches the outline and its long court; flat terracotta roofs, solar along the east wing and the north-west roofs | Cream walls, door on the east |
| `maths.js` (redone in the fourth round, below) | Department of Mathematics, `w37947768` | 2 storeys (OSM levels) | Pitched Mangalore-tile roofs about 10 m wide at 45°: a long wing and one off it to the north-west. Plan narrowed and redrawn where roofs show | The south-west half (under trees) follows the outline; cream walls |
| `iap.js` | Instrumentation and Applied Physics, `w37945494` | 3 storeys (guess) | Plan redrawn: blocks round a paved court; white roofs north and east, concrete south, a tiled strip west, a small hipped-tile pavilion at the south-east | Cream walls, door on the south |
| `serc.js` (redone in the fourth round, below) | Supercomputer Education and Research Centre, `w37945495` | 3 storeys (guess) | Matches the outline: flat tan roof with rows of cooling plant and walled plant yards | Cream walls, door; plant as plain boxes |
| `chemeng.js` | Chemical Engineering, `w37947760` | 2 tall storeys (guess) | Plan redrawn: a square range under a dark grey flat roof round a lawn court with palms, two short east wings | Grey granite walls, door on the west |
| `mbu.js` | Molecular Biophysics, `w37947764` | 3 storeys (guess) | Plan redrawn: stepped flat tan roofs, much under trees; a small red-tiled terrace on the west; a wing across the south | Cream walls; that a dark roof patch is solar |
| `civil.js` | Civil Engineering, `w37976012` | 2 tall storeys, 3 in the middle (guess) | Plan redrawn: a long range under a dark grey roof, a taller middle block with a tan roof, a low south wing | Dark roof drawn flat; grey granite walls |
| `mech.js` | Mechanical Engineering, `w50339429` | 2 tall storeys, 3 on the raised middle (guess) | Redrawn as four blocks: three along the north, a wide south block of terracotta roofs | The east side (under trees) is left out; cream walls |
| `mrc.js` | Materials Research Center, `w37974755` | 3 storeys (guess) | Plan redrawn: a west block with a terracotta roof, a link, an east block of stepped concrete roofs | Cream walls, door |
| `ceas.js` | Centre for Earth Sciences, `w50531779` | 2 storeys (guess) | Plan redrawn: flat terracotta roofs round a lawn court | Cream walls, door on the north |
| `cidr.js` | Centre for Infectious Disease Research, `w49396536` | 2 storeys, 1 on the small block (guess) | Redrawn as three separate blocks: terracotta, grey sheet and concrete roofs | Cream walls; sheet roof drawn flat |
| `cgpl.js` | Combustion, Gasification and Propulsion Laboratory, `w49396563` | about 7.6 m (guess) | Plan redrawn: sheds under one grey sheet roof with rows of roof lights | Roof drawn flat; pale walls |
| `arc.js` | Animal Research Complex, `w699694051` | 2 storeys (guess) | Redrawn as blocks: a north block with tanks, a long south block, a plant yard with cooling units | Cream walls; plant as boxes |
| `hydlab.js` | Hydraulics Lab, `w37974752` | shed about 8 m (map estimate) | Plan redrawn: a big shed under a grey sheet roof, low rooms on its west | The north strip (under trees) kept from the outline; walls |
| `soillab.js` | Soil Mechanics Laboratory, `w37974753` | 2 storeys (guess) | South half: flat terracotta roofs inside the outline; north half under trees | The whole north half; walls |
| `sscu.js` | Solid State and Structural Chemistry Unit, `w37975039` | 2 storeys (guess) | East side: a flat concrete roof fitting the outline; the west two-thirds under trees | The west two-thirds; walls |
| `oldces.js` | Old Centre for Ecological Sciences building, `w103512894` | 2 storeys (guess) | West end: terracotta roofs; the east two-thirds under trees | The east two-thirds; walls |
| `dcps.js` | Diesel Captive Power Station, `w102654158` | 1 tall storey (map estimate) | Flat tan roof over the middle and east of the outline | Concrete walls |
| `primate.js` | Primate Research Laboratory, `w116902548` | 2 storeys (guess) | Pale flat roof over the north-east of the outline | Walls, the rest |
| `structlab.js` | Structures Lab, `w37974629` | 2 storeys (guess) | One patch of pale flat roof; the rest under trees | Nearly everything |
| `caf.js` | Central Animal Facility, `w116902545` | 2 storeys (guess) | Only a corner of pale flat roof | Nearly everything |
| `greenhouse.js` | Green House Facility, `w116902549` | 1 tall storey (guess) | **Nothing**: fully under trees | Everything: a stand-in on the outline |

Outlines that look wrong: Chemical Engineering (the east third of the box is trees), Molecular Biophysics (a loose L), Mathematics (17 m wide where the roofs are 10 m), Hydraulics Lab (takes in the yard), Materials Research Center (a loose box), Civil Engineering (sits north-west of the roofs), Infectious Disease Research, Mechanical Engineering and the Animal Research Complex (one C round separate blocks), CGPL (includes a wooded yard), Earth Sciences (no court, 3 to 4 m off), IAP (misses the steps and the pavilion).

### The centre: old chemistry, stores, bungalows

| Model | Building | Height | What is seen | What is assumed |
| --- | --- | --- | --- | --- |
| `ipc.js` | Inorganic and Physical Chemistry, `w1293925368` | 2 storeys, 1 on small wings (guess) | Plan redrawn as about seven roofs: a long pitched Mangalore-tile wing on the north, more tiled wings west, a white-roofed link, newer flat-roofed blocks east and south-east | Cream walls (white on the newer block), window bays |
| `orgchem.js` | Organic Chemistry, `w700172514` | 2 storeys (guess) | Plan redrawn: a north row (terracotta terrace, pitched tile wing, white flat roof), a big flat block at the south-west, a small tiled roof at the east; the middle is trees | Cream walls, window bays |
| `icwar.js` | Interdisciplinary Centre for Water Research, `w37947761` | 2 storeys, 1 on small blocks (guess) | Plan redrawn: a north row of terracotta roofs, a big blue-grey sheet roof, terraces along the south, small tiled wings | That the north row is this centre's and not Organic Chemistry's; sheet roof drawn flat |
| `caos.js` | Centre for Atmospheric and Oceanic Sciences, `r11005616` | 2 storeys (guess) | Plan redrawn: pale flat-roofed wings round a wooded court, a block stepping out south-west, a pitched tile wing at the north-east | White walls; that the court is open on the north |
| `cryo.js` | Centre for Cryogenic Technology, `o8737f151fa` | 2 storeys (guess) | Outline matches: terracotta terraces on the east wing and middle bar, pitched tile roofs over the two northern parts | Cream walls, door on the east |
| `spl.js` | Signal Processing Lab, ECE, `w346811798` | 2 storeys (OSM levels) | Plan redrawn: two long flat-roofed blocks joined at the east round a narrow yard, solar over the north block | Cream walls, door on the south |
| `stores.js` | Central Purchase and Stores, `w1293925367` | 2 storeys, 1 on the east end (guess) | Plan redrawn: a long terracotta-roofed block, a stub north, white and red roofs stepping east | Cream walls, door on the south |
| `director.js` | Director's Bungalow, `w696136972` | 2 storeys on the main house (guess) | Plan redrawn: a long house under a hipped Mangalore-tile roof, a lower tiled verandah roof along the north front, a tiled porch, a small flat block behind | Cream walls, verandah columns |
| `halskill.js` | HAL-IISc Skill Development Center, `w700366979` | 1 tall storey (guess) | One long hipped tile wing along the outline's north-east edge, two small tiled gables | The plan is that wing only; walls |
| `afmm.js` | Advanced Facility for Microscopy and Microanalysis, `w705794437` | 1 tall storey (guess) | Plan redrawn: a pitched tile wing about 20 × 11 m, a flat annexe on its end | Walls; two small tiled roofs further south are left out |
| `oir.js` | Office of International Relations, `w346811783` | 2 storeys (guess) | Plan redrawn: a stepped block of flat tan roofs | Cream walls, door on the south |
| `jncpres.js` | JNC President's House, `w346811775` | 2 storeys (guess) | Plan redrawn: an L of pale flat roofs | White walls |
| `jncguest.js` | JNC Guest House, `w346811784` | 1 storey (map estimate) | A strip of pale flat roof; the rest under trees | Outline kept; walls |
| `littleelly.js` | Little Elly, `w1117442650` | 1 storey (guess) | Plan redrawn: a small house of pale flat roofs, a pitched tile roof over one room | White walls |
| `sco.js` | Student Council Office, `w346811787` | 1 tall storey (guess) | A tiled roof at the north end; the rest under trees | Tile roof over the whole outline; walls |
| `bsnl.js` | BSNL Customer Service Centre, `w102765292` | 1 tall storey (guess) | One tiled roof through the canopy | Its size (about 15 × 20 m), ridge direction, walls |
| `gassteam.js` | Gas and Steam House, `w37976442` | 1 tall storey (guess) | **Nothing**: tree canopy only | Everything but the outline |
| `temple.js` | Temple, `w1327255356` | 1 storey (map estimate) | **Nothing**: tree canopy only | Everything: the outline, white walls, a small stepped tower |

Outlines that look wrong: Inorganic and Physical Chemistry, Organic Chemistry and Water Research (loose boxes round many roofs; the row between the last two could belong to either), Central Purchase and Stores (twice the building), BSNL (a 43 × 35 m box of trees), HAL-IISc (the south-west leg is a yard), AFMM (a zigzag that cuts through the real roof), Signal Processing Lab (about 6 m west, and open on the wrong end), CAOS (about 4 m off, misses the south-west block), Director's Bungalow, JNC President's House, OIR and Little Elly (squares two to three times the roof). The Temple's outline may be about 4 m off.

### What to check first

Models that are stand-ins because nothing of the building shows under the trees: `health-centre.js`, `ramanujan-a.js`, `ramanujan-b.js`, `ccmd-a.js`, `greenhouse.js`, `gassteam.js`, `temple.js`, and `studio-apts.js` (bare site in the picture). One identification is a guess: `amenities-hall.js`. Each of these needs a walk or a photo before it means anything.

Still without a model: S-Block, the NMR Research Centre, Kaveri Married Apartments (outlines unusable), Gymkhana and the hall east of it (under construction in the picture), and the 219 unnamed buildings.

## Faces from pictures (added 2026-12-11, fourth round)

Ten of the third-round models redone from pictures of the buildings' faces, so they stand with NBH and Sarvam. The pictures are on the departments' own websites or in videos: looked at, nothing copied or kept. Wikimedia Commons was checked first and has open photos of only one of these (Electrical Engineering). Plans and roofs are unchanged from the third round; heights are still not measured.

| Model | Pictures looked at | Now seen | Still assumed |
| --- | --- | --- | --- |
| `ece.js` | ece.iisc.ac.in: home page banner (2026) and a media picture of the building (2021), both the front face square-on with the name board. The aerial's porch roof and round pond tie them to the east face | Buff-grey dressed granite block walls with a stone parapet; two tall storeys; upper-floor maroon timber windows under one long thin sunshade with a green edge; a middle bay standing forward and above the parapet, with a glazed double door, a flat white canopy with a green fascia carrying the name, a triple window above; steps, a path, a round lily pond | Ground-floor windows (behind trees in both pictures); every face but the east; the pond's size |
| `serc.js` | serc.iisc.ac.in: a 2023 picture of the entrance with the SERC letters; open-day photo pages (two look out through the porch). The aerial's paler roof over the road places the entrance on the south face | Rough terracotta-coloured plaster; a wall of deep upright slots between piers, glass over a ribbed maroon panel, above a solid base with planter boxes; the entrance as a bridge carried over the road with SERC on its beam; a tiled ramp along the wall; stepped planters across the road | The third storey (two are seen); the bridge's exact reach (may stand a few metres too far south); the north, east and west faces |
| `aerospace.js` | aero.iisc.ac.in: the home page's drone still (2023, both big roofs from above) and the history page banner (2017, the east block end-on across the bridge). YouTube short Wcjs1tu6EDU "Aerospace building, IISc Bangalore" (2021): bridge, A-frame, block faces | **The third round's "two hangar halls" were wrong.** Each big roof is a butterfly canopy of grey ribbed sheet, wings up, with a rust-red valley gutter on the diagonal, on slender white posts over the terracotta roof terrace of a two-storey block. Blocks: red-brown stone ground floor with slit openings in threes, pale cream above, low parapet. The canopies meet tip to tip over an open first-floor bridge with a brown A-frame beside it; a lower canopy over a dark glazed front at the east block's far end. Flat blocks: pale cream, an ochre band along the roof edges, windows with sunshades | All heights (terrace about 8 m, wing tips about 15.5 m); which way the banner and the short face (no name board); three storeys on the south block; the main entrance and its board (not seen in any picture) |
| `maths.js` | math.iisc.ac.in: the home page's department photo (old, small, undated), the same on the department poster | White plaster; long faces in groups of three bays between broad white piers, each bay a maroon panel with a dark window over it; maroon sunshade bands; a dark strip under the tiled eaves. Where the wings meet: a cream two-storey gallery with white posts, a broad flight of steps with white balustrades up to a first-floor door, a round fountain in front | That the photo shows the north angle (no name board; inferred from the plan and tiled eaves), so where gallery, steps and fountain stand; the faces the photo does not show. The photo suggests the long wing runs about 6 m further than the plan: not proven, plan kept |
| `biosci.js` | YouTube BwuDJ2lnhnM, a 2021 walk-through of the Biological Sciences building: entrance front, concourse, inner court, corridors, name boards. The aerial's white pergola slats place the entrance on the east face of the north-east block. Department home pages had no exterior pictures | Ivory plaster outside, pale yellow round the courts; main entrance under a three-storey pergola on square columns, steps, timber-and-glass doors, a maroon "Biological Sciences" board, big dark-framed grids of glass; windows as wide dark-framed grids, no sunshades; court faces as open corridors behind parapets with grey louvre bands; a tree court with a broad stair and department boards (added to the plan as a sixth court) and a curved grey bay with ribbons of tinted glass; four levels counted at the court stair | Storey height; the window rhythm on most of the perimeter (not in the video); the exact place of the stair and boards; the tree court's size (about 3 m) |
| `cense.js` | cense.iisc.ac.in: the home page's overview drawing (2024) and a gallery picture of the hall (2025). YouTube 7T9qDXJU8_c "Cense winter school 2025", two stills | White walls; a tall white face of deep square frames, six wide by three high, on a blank base that splays out to the ground; an ochre stair tower above the roof with a tall red panel carrying the CeNSE name; a four-storey wing with recessed balconies, red ground floor and a taller grey end; a long flat white entrance canopy on columns in the corner; window bands under continuous white sunshades; a white stretched-fabric roof over the south-west block's hall | **Which faces the pictures show**: no name board or landmark fixes the side, so the gridded face, tower, balcony wing and canopy are placed round the paved forecourt as a best fit. A low red rounded part with round windows is seen but could not be placed, so it is left out |
| `ee.js` | Commons "Indian Institute of Science - Electrical Engineering Department" 1, 2, 3 (CC0, May 2011): the entrance with the name on the canopy, square-on and from the corner. **[open]** ee.iisc.ac.in about page (2021): the same entrance today, and an old view of the entrance block with a long wing each side | Pale buff-grey block-stone walls, no plaster. Entrance block: tall blank ground storey, upper storey set back behind a teal cornice, five pale-blue casement windows under one sunshade, a little taller than the wings; a wide flat canopy with teal fascia, glazed entrance, three steps, the name standing on the canopy edge, thin white splayed poles, a stone-walled raised bed. Wings: two storeys of long window bands under continuous sunshades | **Which corner the entrance is**: taken as the north-east corner facing north (road in front, cycles to the right, a redder roof patch there); it could face east. Lettering drawn white (2021 picture; red in 2011). Window bands on the south, west and court faces. The third round's guessed south doorway is removed |
| `csa.js` | csa.iisc.ac.in: the header picture of the entrance with CSA on the tower and the name on the porch; the department's floor plans, ground and second floor (2019) | White to pale-grey plaster; a stair and lift tower in the north-west corner block with red CSA letters, a grey louvre strip and slit windows; a flat white porch on square columns in the nook south of the tower, facing west, with a red name on its fascia; upper-floor windows in one band inside a deep white box frame; three storeys (second-floor rooms in the plans; agrees with OSM) | The floor plans' orientation (no north arrow; read so that EE sits where the plan labels it), and so the entrance being on the west; the boxed bands repeated along the west face; plain bays on the other faces. The porch name is drawn as blocks, not spelled (the sign font lacks some letters) |
| `physics.js` | physics.iisc.ac.in about page (2024): the main entrance, board reads PHYSICAL SCIENCES. YouTube 8FFqvCQmO4U "Physics Department, Indian Institute of Science Bangalore" (2021): approach, entrance, east face, courtyard, bridges, first-floor terrace. YouTube xl04EmaouR8 "A short tour to physics department IISc" (2021) | Pale cream plaster over a ground floor of pink-brown block stone; one-storey stone bays standing out on the east face; dark upper windows each beside a terracotta strip; plain stair towers a storey above the roof; open bridges with cream walls and red sheet roofs at two levels; a tall plain portal with a brown board, steps and glazed doors; a first-floor terrace in red tile; a lawn inside. **Plan corrected**: the third round had the north wing and middle block about 10 m too far west, over the lawn. **Storeys now 3** (stone ground floor and two cream floors on the east face), not the third round's guess of 4 | That the portal faces east (no picture names the side); where the three towers and two bridges stand; all faces of the south-west bar (in no picture), which may be the newer "annex" with maroon fins seen in the video; storeys on the west side |
| `chemsci.js` | ipc.iisc.ac.in: the department's pictures of the building and a plan sketch with blocks A to F. YouTube 8FFqvCQmO4U (the narrator names it; also seen from the Physics terrace). An iisc.ac.in notice (2019, read as a search snippet): ground + 3 floors, 19 m **[text]** | Ground storey of terracotta-orange plaster under cream upper floors; ground-floor windows in cream surrounds, upper windows beside terracotta strips; a half-round bay of dark blue glass, two storeys on the terracotta base under a glass half-cone, in the middle of the west front; a hall block above the roof under a grey metal roof; a blue glass stair tower in the middle court; four storeys of 4.3 m; lawn in the north and south courts, paving in the middle one | The main door (no picture shows it; the door at the foot of the glass bay is a guess); the glass bay's size; window rhythm. Terracotta also appears higher up on some blocks and is not drawn; open links on round columns between blocks are left out |

Still to settle on these ten: which side several entrances face (Physics, CeNSE, EE, Mathematics rest on inference, not a name board or a compass), and all heights. A walk past each with a phone would settle both.

The video reader keeps its own copies of the videos it read under `~/.link-reader/` on the machine that did this work; nothing from them is in this repo.

