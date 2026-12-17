# Building models under review: evidence

Models in `campuses/iisc/models/`. The [Sarvam reference register](../docs/sarvam-references.md) identifies the studies used by the detailed map. Compare the earlier geometry in `models.html?m=<model>`. Coordinates are `campus.json` metres (x east, y north).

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
