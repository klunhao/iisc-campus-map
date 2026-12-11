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

- BPCL Hostel (`w1037791889`): its OSM outline is a plain 68 × 42 m rectangle, but the aerial shows a scatter of small stepped blocks under trees. It needs a new outline first, from a walk or a clearer picture. Open Buildings sees 9% of it.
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
- P Block, Shopping Plaza, the staff houses round Janata Bazaar: not looked at yet.
- The sports grounds themselves (cricket, football, hockey, tennis) are areas in the map, not buildings.
