# IISc landmarks: modelling notes (v2)

For the landmarks agent. Coordinates are `data/campus.json` local metres (x east, y north). Photos are in `ref/photos/` (`commons-*` are Wikimedia Commons, licence per file in `ref/photos/_commons_meta.json`; `maps-local/iiscweb-*` are from iisc.ac.in, local reference only).

Confidence marks: **[photo]** seen in a photo here, **[osm]** from the footprint or tags, **[text]** from a written source, **[guess]** my estimate from proportions. Colours are hex guesses read off the photos and nudged toward the pastel look.

Corrections to the brief: the Main Building is **grey granite, not cream**, and its tower has **no clock**. Its front faces **north**.

## 1. Main Building (Faculty Hall, "Tower Building"): the hero

- **OSM id `w93585381`**, centroid (165, −437). The whole building is this one footprint. 2019 map nos. 84 (Faculty Hall), 98, 100. **[osm]**
- Footprint: a long thin bar, **92 m long × 21 m deep** (27 m with projections), long axis rotated **−3.5°** (east end slightly south). Shallow projections on the **north** face: west end pavilion (x 118…130), centre porch (x 157…168), east end pavilion (x 198…210). Centre line x ≈ 162.5. **[osm]**
- **Front faces north**, toward the J.N. Tata statue at (160, −387) and the formal cross-path garden beyond. The main gate and C.V. Raman Road are behind it, to the south. **[osm + photo]**
- Built 1912–13, C.F. Stevens & Co., Bombay; "silver-grey granite with a red-tiled roof in a classical style"; tower planned at 150 ft. **[text]**

Front elevation (`commons-IISC_Bengaluru_main_building_2026.jpg` is the best wide shot; also `commons-IISC_Bangalore_01.jpg`, `commons-IISc_convo_hall_2.jpg`, `commons-IISc_Bengaluru_2020.jpg`):

| Part | Size | Notes |
| --- | --- | --- |
| Wings (left and right of centre) | 2 tall storeys, eave ≈ **11 m**, ridge ≈ **15 m** **[guess]** | one continuous **terracotta Mangalore-tile roof**, ridge along the long axis, pitch ≈ 30°, thin pale gutter line at the eave |
| Ground floor of each wing | **8 round arches** per side **[photo]** | open arcade with a veranda behind; pitch ≈ 3.6 m, opening ≈ 2.4 m wide × 4 m tall; square piers with horizontal banding; a keystone on each arch; whitewashed wall inside; 3 long steps along the arcade |
| First floor of each wing | **8 tall rectangular windows** per side, one above each arch **[photo]** | maroon-brown wooden frames (2 × 4 panes), stone sill with a small apron panel |
| End pavilions | ≈ 11.7 m wide, project ≈ 2–3 m **[osm]** | gable **pediment** facing north with a large blind arch (`commons-IISc_Admin_Building_Right_Side.jpg`); own small tiled roof |
| Centre block | ≈ 17 m wide: a ≈ 9 m pedimented bay between two ≈ 4 m flank bays **[guess]** | projects ≈ 2 m; cornice ≈ 12.5 m, pediment apex ≈ 16.5 m |
| Centre bay | ground: porch of **2 columns** + flat entablature, wooden double door. First floor: one **giant round-headed window** (≈ 3 × 6 m, fan-light with a circle, `commons-IISc_central_office_2.jpg`) set in concentric recessed arches, with a small **balustraded balcony** at its foot. Triangular **pediment** on top | |
| Flank bays | one rectangular window per floor (ground-floor one has its own little pediment) | each topped by a **cupola turret** |
| Two cupola turrets | ≈ 3 m square, ≈ 5.5 m tall, top ≈ 18.5 m **[guess]** | one arched opening per face, heavy cornice, stepped/bell-shaped stone cap |

### The tower

Square granite tower on the centre line, rising behind the pediment (set back ≈ 6–8 m from the front wall, about mid-depth). Photos: `commons-IISc_Admin_Building.jpg` (front), `commons-IISC.jpg` (close-up of the top), `commons-IISc_Admin_Building_Right_Side.jpg` (oblique).

| Stage | Height above ground | Plan | Details |
| --- | --- | --- | --- |
| Shaft | 15 m → **≈ 31 m** | square, ≈ **6.5 m**, battered to ≈ 6 m at the top | plain ashlar; a shallow recessed tall panel on each face; **3 small slit windows** stacked on each face's centre line |
| Cornice | ≈ 31 → 32 m | overhang ≈ 0.6 m | **2 pairs of heavy brackets** per face under a moulded cornice |
| Belfry stage | ≈ 32 → **39 m** | ≈ 5.5 m, **corners chamfered** with a pair of free-standing round columns at each corner | each face: a tall maroon window, a small **balustraded balcony** at its foot, a curved pediment above; strong cornice |
| Lantern | ≈ 39 → **43.5 m** | ≈ 3.6 m, octagonal | one arched opening per main face, corner pilasters, cornice |
| Cap | ≈ 43.5 → **45.7 m** (150 ft **[text]**) | ≈ 3 m | low **ribbed stone dome**, bell-shaped, with a short finial rod. Stone-coloured, not copper |

Stage heights are **[guess]** from photo proportions, pinned to the 150 ft total. A flagpole with the tricolour stands on the roof in front of the shaft. No clock.

Colours:

| Thing | Hex |
| --- | --- |
| Granite, lit | `#c9c1b0` |
| Granite, shade and joints | `#a69f91` |
| Granite, weathered cornices | `#8f8a80` |
| Roof tiles | `#c0623f` lit, `#a14e33` shade |
| Window and door wood | `#6b2e2a` |
| Veranda wall inside the arcade | `#ece7dc` |
| Forecourt ground | `#d2a273` |

Surroundings **[photo]**: the forecourt between the facade and the statue is **bare tan sand, not lawn** (≈ 90 × 35 m). Tall **Araucaria** conifers (Christmas-tree shape, taller than the roof) stand at both ends of the facade and behind it. Potted plants and clipped shrubs by the door.

## 2. J.N. Tata statue (Memorial to the Founder)

- OSM POI `Jamsetji Tata Statue` at **(160, −387)**: ≈ 37 m north of the facade, on its centre line. **[osm]**
- **The figure faces south, toward the Main Building**; from the garden side you see its back with the tower behind (`maps-local/iiscweb-Main-Building-and-Tata-Statue.jpg`, `commons-IISc_Bangalore.jpg`). Front view through the building's door: `commons-IISc_central_office.jpg`.
- Form **[photo]**: dark bronze standing figure in a long coat and cap (≈ 2.7 m) on a tall pale-granite pedestal (≈ 4.5 m high, ≈ 1.6 m square) with two bronze seated allegorical figures against the pedestal (`commons-Calliope_and_Minerva.jpg`, `commons-Juno_and_Vulcan.jpg`). The pedestal stands in the middle of a **curved stone wall** (exedra, concave toward the building, ≈ 16 m wide, ≈ 2 m high) whose ends are square piers carrying **dark bronze relief panels**. Three broad low steps on the building side. On the garden side a low **stone balustrade** rings it. Total height ≈ 7.5 m **[guess]**.
- Colours: bronze `#3d423c`, granite `#d9d1bf`, sandstone trim `#d8b98a`.
- Sculptor Gilbert Bayes, unveiled 1922. **[text]**

## 3. JRD Tata Memorial Library

- **OSM id `w37931109`**, centroid (16, −522). Main block ≈ 58 × 61 m (x −15…43, y −554…−493) plus a 13 × 15 m stub at the NE corner. 2019 map no. 52. **[osm]**
- Modernist, 1960s. **3 storeys, flat roof**, ≈ 12.5 m. **[photo]** `commons-Library_building_at_IISC_Bangalore.jpg`, `commons-IISc_library.jpg`, `commons-Jrdtml2.jpg`.
- Entrance face: a centre panel of **random-rubble grey stone** (≈ 30 m wide, full height) dotted with small square cream-framed windows (≈ 6 per row, 3–4 rows each side); in its middle a 3-bay, 2-storey **glass wall** over a flat entrance canopy on 4 slim columns, with "J R D TATA MEMORIAL LIBRARY" in white block letters on the canopy edge. Left and right of the stone panel: **pale yellow** wings with vertical fins every ≈ 3 m and grey **concrete jali (lattice) screens** in each bay, two rows per floor.
- Roof edge: a deep overhanging fascia painted **sage green**.
- Which side the entrance is on is not confirmed from photos: put it on the long side that faces the nearest road.
- Colours: wall `#efe9b4`, stone `#a89c8a`, fascia `#8aa35e`, jali `#9aa0a0`, glass `#6f8f9c`.
- Big gulmohar / rain trees stand right in front, on a grass bank above the road.

## 4. J.N. Tata Auditorium (National Science Seminar Complex)

- **OSM id `w103539128`**, centroid (262, −835), obb 96 × 69 m rotated −50°: a fan / stepped plan with zig-zag edges, next to the J.N. Tata Auditorium gate in the south. `alt_name` National Science Seminar Complex. 2019 map no. 85. **[osm]**
- 750-seat steeply raked auditorium plus halls A, B, C, foyers, and an **open-air auditorium on the terrace** reached by wide stairs. **[text]** iisc.ac.in.
- Exterior **[photo]** `maps-local/iiscweb-NSSC-JN-Tata-Auditorium.jpg`: low, horizontal, modernist. **Flat white concrete roof slab with a deep overhang** forming an entrance canopy on plain white square columns; walls of **pinkish-brown rough-cut stone in long courses**; red block letters "NATIONAL SCIENCE SEMINAR COMPLEX" on the white fascia; dark glazed foyer behind; red steps; brick-paved forecourt with potted flowers.
- Heights **[guess]**: foyer and side halls ≈ 5 m, main auditorium volume rising to ≈ 12–14 m toward the wide end of the fan.
- Colours: roof slab `#f1efe8`, stone `#b08a7c`, lettering `#c8473f`, paving `#c98f73`.

## 5. Gymkhana

- 2019 map no. 122 puts it at ≈ (−343, −634). In OSM (Nov 2026) that footprint is **`w1570323574`, tagged `building=construction`** inside a `landuse=construction` area, so it looks to be under redevelopment. Recorded in `data/overrides.json` as a note; **not renamed**. The grounds are separate (`w1319188521` IISc Gymkhana, cricket `w27286098`, hockey `w26983364`, football `w1319188526`, tennis ×2).
- How it looked in 2024 **[photo]** `commons-IISc_Gymkhana_day_2024.jpg` (night: `commons-IISc_Gymkhana.jpg`): 2–3 storey block, **peach/salmon walls** `#f0c4a8`, a dark red-brown band `#9c4a3c` at first-floor level, a row of small square clerestory windows, a **sawtooth of small red pyramid roofs** along the top, a flat porch with the sign "INDIAN INSTITUTE OF SCIENCE GYMKHANA", royal palms in front.

### 5b. The grounds (Dec 2026, `landmarks/gymkhana.js`, woods in `data.mjs`, two blocks in `overrides.json` `add`)

Marks as in `ref/models.md`: **[looked]** seen on Google satellite (geo-reference skill, a 10 m campus-metre grid laid on it), nothing traced into OSM, the images kept only in git-ignored `ref/gymkhana/`; **[osm]** from OSM tags; **[photo]** an openly licensed photo.

- The grounds sit south-west of C V Raman Road, reached by the covered footbridge `w37930147` **[osm]**.
- **Cricket ground** `w27286098`: a red running track of about six lanes, 8 m wide, round the field; outer edge x −511.5…−373.5, y −537.5…−692.5, drawn as an ellipse centred (−442.5, −615) **[looked]**. OSM's ring sits 2–3 m inside the outer edge, 9 m inside on the north. Terraced galleries outside the track on the north-east, from just north of east round to north **[looked]**; their height (4 steps of 0.45 m) is a **[guess]**. A lattice floodlight mast shows behind the Gymkhana in the 2024 photo **[photo]**; not drawn, as the masts' number and places are not clear from above. Blue and purple patches at the field's east and west edges look like temporary covers: not drawn.
- **Football** `w1319188526` and **hockey** `w26983364`: artificial turf **[osm]** (`surface=artificial_turf`), football the darker blue-green and hockey a brighter green, with full markings **[looked]**. Turf edges from the aerial: football x −607…−507, y −524…−470; hockey x −605…−513, y −585…−530 (OSM's football ring stopped 13 m short on the east; `data.mjs` sets both rings to these). Red paving round and between them, running east to the track **[looked]**.
- **Tennis** `w346876301`, `w1319188525`: two blue hard courts on a green surround, enclosure x −497…−460, y −526…−481 **[looked]**.
- **Two small blocks not in OSM or Overture** **[looked]**: grey-roofed, north of the football ground (x −605…−570, y −466…−455) and south of the hockey ground (x −568…−547, y −607.5…−596), each beside a red-paved strip. What they are (pavilion, changing rooms, store) and their storeys are a **[guess]**.
- **Woods**: the aerial shows this corner as closed canopy, with clearings only for the grounds, the PD Block and the Jawahar Visitors House; OSM maps it as a park. Four wood outlines in `data.mjs` (`x_gym_wood1`–`4`), kept 4 m inside the campus wall, ±5 m **[looked]**.
- **Not changed, for a person to check**: the **PD Block** `w346876430` footprint runs about 45 m further south than the roofs the aerial shows (x −669…−630, y −497…−530; the rest is canopy, which may hide a wing); the **Jawahar Visitors House** `w346876258` is a courtyard building whose roofs reach about 10 m further east than OSM's outline. Open Buildings 2.5D heights for both are weak (4–4.5 m median, under 40% of the footprint seen through the trees). The **Gymkhana building** `w1570323574` stood in the 2024 photos, and the aerial shows its row of pyramid roofs; OSM (2026) still tags it `building=construction`. Left as OSM has it until someone confirms whether it is being rebuilt.
- The arc of slim trees along the road round the cricket ground's west side is the engine's casuarina avenue for that road (Casuarina Marg): not checked against the ground.

## 6. Main Guest House

- **OSM id `r16170559`**, centroid (304, 86), ≈ 69 × 57 m with one courtyard. 2019 map no. 160. **[osm]**
- No usable exterior photo found (the Commons file named "IISc guest house" shows a different, new tall block). Leave it to the generic buildings module; do not invent details.

## 7. Other buildings with photo evidence (generic buildings module can use these)

| Building | OSM id | What the photo shows |
| --- | --- | --- |
| Electrical Engineering | `r8727295` | 2 storeys, **pale buff stone blocks** `#d9d2b4`, **teal** `#3f8f8f` flat canopy, cornice band and window frames, red block lettering (`commons-Indian_Institute_of_Science_Electrical_Engineering_Department.jpg`) |
| Electronic Systems Engineering (old CEDT) | `r9722962` | 2 storeys, white rough plaster with **brick-red panels and frame** `#a8443a`, concrete pergola over the entrance, stacked concrete balconies (`commons-CEDT_IISc.jpg`) |
| Open circuit wind tunnel | part of the aerospace area | large flared inlet (`commons-Open_circuit_wind_tunnel.jpg`) |
| New tall residential / visitor block | not identified | 7–8 storeys, cream/pale peach, flat roof, rising out of unbroken canopy (`commons-IISc_guest_house.jpg`) |

## 8. Campus character (for buildings and nature agents)

- Three building generations: (a) 1910s–50s, 1–2 storeys, granite or cream walls, **red Mangalore-tile hipped roofs**, verandas; (b) 1960s–80s, 2–4 storeys, flat roofs, cream / pale yellow with concrete fins, stone panels, coloured fascias (sage, teal, brick red); (c) 2010s on, 6–12 storeys, off-white / pale peach, flat roofs.
- Seen from a height the campus is one continuous canopy with only the tall new blocks and the tower poking out (`commons-IISc_guest_house.jpg`).
- Roads are tree tunnels. **Gulmohar Marg** runs under gulmohars that turn flame-orange in April–June (`commons-IISC_Bangalore_Campus.jpg`, `commons-Gulmohar_Marg_IISc_2018.jpg`, `commons-IISc_2.jpg`). Road names in OSM are tree names (Gulmohar, Mahogany, Badam, Silver Oak, Kadamba, Arjuna, Tala, Amra, Nilagiri, Casuarina), a good hint for which species to plant along each.
- Ground under the trees is often bare red-brown laterite, not grass.

## 9. Tree cover (canopy mode, Dec 2026)

- `campuses/iisc/canopy.png` + `.json` (published): Meta/WRI 1 m canopy height (CC BY 4.0), imagery **2019-12-28** for the IISc tile, with canopy dropped where a **Sentinel-2 scene of 2026-11-23** shows 10 m NDVI under 0.35 (trees gone since). 53% of the box under canopy. **[measured]**
- `ref/canopy/canopy-private.png` (git-ignored, never published): trees segmented from the Google satellite image (2024–25 by its buildings; Google gives no date), heights from the 2019 map where it has them, else 9 m. 59% under canopy. Matches the aerial better (e.g. the strip north of the cricket ground the 2019 map misses). Look at it locally: `index.html?canopy=ref/canopy/canopy-private.png`. **[looked]**
- Both grids blank pitches, water, car parks and playgrounds. Made with the geo-reference skill's `canopy.py`; comparisons in `ref/gymkhana/7-tree-cover/`.
- The hand-drawn Gymkhana woods (`data.mjs` `x_gym_wood1`–`4`) now only colour the ground and pick the wood mix of species: in canopy mode the grid decides where trees stand.
- **Later (a visitor's note, Dec 2026):** canopy mode puts trees in the right places, but the species look wrong. The real canopy is mostly broad, spreading shade trees (rain tree, gulmohar, mango and the like), while the map mixes in many conical and columnar ones (casuarina, silver oak, eucalyptus columns). Next step: in canopy mode, weight the mix towards broad crowns, and keep the columnar species to the rows and avenues where they really stand (e.g. Casuarina Marg).

## 10. Floodlights and nets (Dec 2026)

In `landmarks/gymkhana.js` (`LIGHTS`, `NETS`); the pictures are in `ref/gymkhana/8-lights-nets/` and `9-claude-vs-astra/`.
- **Counts, heights and lamps** come from IISc tender IISc/Tender-ELE-4/2022-23 (Feb 2023), its bill of quantities **[cited]** (https://iisc.ac.in/wp-content/uploads/2023/02/GymkhanaTDfloodLight.pdf, p. 79-82):
  - cricket: 4 masts of 30 m, 36 x 960 W lamps each
  - football: 4 masts of 20 m, 16 x 500 W each
  - hockey: 8 masts of 16 m, 8 x 500 W each
  - all tubular steel high masts with a head frame and a caged ladder
- **Oval masts**: lamp-frame marks at bearings 120°, 217° and 298° from the oval's centre **[looked]**. A mast by the Gymkhana building is in the Commons photo IISc_Gymkhana (2024) **[photo]**; its bearing of 35° is a **[guess]**. Places ±8 m.
- **Pitch masts**: along both long sides.
  - Football, north side: x −585 and −528, from their shadows **[looked]**.
  - Hockey, south side: about −577, −548 and −519 **[looked]**, spread to four.
  - The strip between the pitches holds a row of shadows, read as the other side's masts **[looked]**.
  - Each x is ±4 m.
- **Nets**:
  - Turf pitches: on their edges, from the dark fence line on the aerial **[looked]**.
  - Cricket ground: a cage on the track's outer edge, from the dotted line of posts round it on the aerial and a visitor who knows the ground **[looked]**.
  - Heights (pitch 7 m, oval 6 m) and gates are a **[guess]**.
- To check on the ground: net heights, where the oval cage has gates, and the north-east mast's place.
