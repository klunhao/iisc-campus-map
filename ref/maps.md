# Existing IISc campus maps

What is already out there, how current it is, and what each one tells us that OpenStreetMap (our geometry source) does not. Copies live in `ref/photos/` and `ref/photos/maps-local/`. `ref/` is git-ignored, so these are local reference copies only: none of them has an open licence except the Commons photo, so do not publish or bundle them.

## The maps

| # | Map | URL | Local copy | Date | What it is |
| --- | --- | --- | --- | --- | --- |
| 1 | **IISc Campus Map 2019** (Gubbi Labs, from OSM data) | https://iisc.ac.in/wp-content/uploads/2019/03/IISc-Map-2019.pdf | `ref/iiscmap2019.pdf`, full-res page image `map-iisc2019-page1-full.jpg` (1754 × 2480) | Mar 2019 | The official numbered map: 179 numbered places in 16 groups, colour-coded by use, with gates, walkways, play grounds, green cover. Page 2 is the index |
| 2 | **IISc Campus Map 2016** (same Gubbi Labs map, earlier edition, with an A–H / 1–5 grid) | https://www.iisc.ac.in/wp-content/uploads/2016/02/New-IISc-Map.pdf, shown on https://www.iisc.ac.in/about/general-information/campus-map/ ("Getting around campus", still the page's map today) | `maps-local/iisc-official-map-2016.pdf`, `.jpg`; same file re-hosted as `maps-local/ece-openday-iisc-map.pdf` | Mar 2016 | Same numbering as 2019 plus grid references per entry and road labels (M S Ramaiah Road, C V Raman Road, New BEL Road) |
| 3 | **Open Day 2026 map** | https://btech-ug.iisc.ac.in/images/map_final_2026.jpg (page: https://btech-ug.iisc.ac.in/open-day/map) | `maps-local/btech-openday-map-2026.jpg` | early 2026 | **The most current one.** Grey building footprints with a blue dot per department (acronyms), 4 × 5 grid, gates, parking, help desks, food stalls |
| 4 | Open Day 2025 map | https://openday.iisc.ac.in/files/Map_Open_Day_2025.pdf | not saved (server returned an HTML stub) | Mar 2025 | Same style as #3 |
| 5 | **Transvahan (e-rickshaw) route map** signboard | https://commons.wikimedia.org/wiki/File:Transvahan_Map,_Indian_Institute_of_Science,_Bangalore_(2025).jpg (CC BY-SA 4.0) | `commons-Transvahan_Map_Indian_Institute_of_Science_Bangalore_2025_.jpg` | Oct 2025 | Road skeleton with 5 colour lines and named stops |
| 6 | IISc Press "orienting map" leaflet | https://ecoinsee.org/lib_docs/conference-2016/Orienting_Map_IISc.pdf | `maps-local/insee2016-orienting-map.pdf` | 2014 | Fold-out visitor leaflet. Page 2 is a drawn map with its own numbering (1–83), a 4 × 5 grid, lat/lon ticks, gates and outer roads: clearly the base drawing the Open Day maps reuse. Page 1 has phone numbers, a climate table and photos of the Main Building |
| 7 | Conference visitor map (WINE 2017) | https://gtl.csa.iisc.ac.in/wine2017/IISc_map.pdf | `maps-local/wine2017-iisc-map.pdf` | 2015 | Same IISc Press leaflet, 2015 printing |
| 8 | iisc.ac.in "Locations" pages | https://www.iisc.ac.in/locations/iisc-main-campus/ and one page per venue | none | live | A pin per venue on an embedded web map; no footprints |
| 9 | OpenStreetMap | https://www.openstreetmap.org/relation/9676004 | `data/raw/osm_campus.json` | fetched 2026-11-27 | Our geometry. The 2016/2019 official maps were drawn from it |

Not found: any illustrated (hand-drawn) or 3D map of IISc. The BTech site mentions a "virtual walk", which is photos, not a map. Google and Apple Maps cover the campus with satellite imagery and building outlines; I did not save anything from them (their terms do not allow it) and did not use them for names.

## Lining the 2019 map up with our data

The 2019 map image is a plain lat/lon plot (x stretched by 1/cos 13°), so one affine transform puts our metres onto its pixels. Fitted by maximising overlap of OSM footprints with building-coloured pixels (`ref/photos/_fit.html`, score 0.52 of sample points on building colour):

```
px = 1.03492·x + 0.00635·y + 859.87
py = 0.00379·x − 1.00604·y + 1326.92        (x, y in data/campus.json metres; px, py in map-iisc2019-page1-full.jpg)
```

The scale bar printed on the map is wrong (it implies 1.15 px/m; the real scale is ≈ 1.03 px/m east–west, 1.006 north–south): do not measure with it.

Overlay tool (footprints + ids drawn on the map), used for every match in `data/overrides.json`:

```sh
npx campus-shot "ref/photos/_overlay.html?z=0.5" .shots/reference-ov2.png --w=880 --h=1240          # whole campus
npx campus-shot "ref/photos/_overlay.html?z=4&x0=480&y0=740&ids=1&fs=12&full=1" .shots/x.png      # zoom, full ids
```

Blue outline = building with a name, magenta = no name (`*` after the id). `x0`, `y0` are the top-left corner in map pixels, `z` the zoom.

## What the maps tell us that OSM doesn't

1. **Which side is the front.** The formal garden with diagonal cross paths lies north of the Main Building; the statue sits between them. The Main Building therefore faces north (confirmed by photos).
2. **Use of each building** (2019 legend colours): academic, activities, amenities and medical, auditorium and halls, bank, food, guest house, non-academic (admin and hostels), residential. Used for the `kind` fixes in `data/overrides.json`.
3. **Names for buildings OSM leaves blank**: Chemical Sciences Building (`r9675593`, map no. 9), Aryabhata Married Apartments (`w1391861756`, no. 101), Student Amenities Centre (`o8223f46250`, no. 124), State Bank of India (`w1293934498`, no. 139), Government High School (`w1319188523`, `w1319188524`, no. 60).
4. **Several departments per building.** One footprint often carries 3–7 numbers: the Biological Sciences building `w398078191` (nos. 1, 2, 3, 6, 8, 20, 87), the SID building `w37974375` (19, 56, 64, 68, 71), the Entrepreneurship Centre `w37974511` (28, 58, 75, 78), CSIC `w37974425` (51, 66, 90), the Main Building (84, 98, 100), the physics L-block `w696136985` (41, 45). A search box should find the building from any of its tenants.
5. **Gates, with names**: Main Gate, D Gate, Circle Maramma Gate, Gymkhana Gate, JN Tata Auditorium Gate, KV Gate, Management Studies Gate, Mattikere Road Gate, NIAS Gate, Ramaiah College / New BEL Road Gate (2019); CVH gate, Substation gate, Security gate (2026 names). OSM has the gates as untagged barrier nodes at best.
6. **Things with no OSM footprint**: Garden and Nursery (no. 95, ≈ (286, −94)), Shubhodaya Child Care Centre (no. 133, ≈ (−120, −298), POI only), Studio Apartments (no. 119), NIAS and its auditorium and guest house (nos. 70, 86, 163: outside the OSM campus boundary, north-west corner), the airstrip (legend "Airstrip", now the hospital construction site).
7. **Outer road names**: C V Raman Road (south-west), M S Ramaiah Road (west), New BEL Road (east), Mattikere (north-west).
8. **Shuttle stops** (Transvahan sign): Main Gate, JRD Tata Library, Nesara, New Hostels Complex, Sarvam Complex, Faculty Club, Biological Science Building, D Gate, Health Centre, Students' Council, ECE, Super Bazaar, Faculty Quarters, CVH Gate, Maramma Circle Gate, Satish Dhawan Auditorium, IAP, Civil, SERC, MBU, IPC, Mechanical, CGPL, ICER, N Block Hostel, Main Guest House, JNC Guest House.

## Where the campus has changed since 2019 (OSM is newer and wins)

| Place | 2019 map | OSM, Nov 2026 | Open Day 2026 map |
| --- | --- | --- | --- |
| Gymkhana (≈ (−343, −634)) | no. 122 Gymkhana, 143 Gymkhana Cafe, 150 basketball | `w1570323574`, `w1570323575`: `building=construction` | not marked |
| Strip west of the gate lawn (≈ (100, −626)) | 92 DIGITS, 49 CSSP, 83 Choksi Hall | `w1570323568` `building=construction` (area "B Tech Complex") | "UG Programme" pin is just north of here |
| Strip east of the gate lawn (≈ (208, −613)) | 69 Lecture Hall Complex, 59 GATE Office, 50 CCE | `w1570323569` `building=construction` | |
| Admin block east end (≈ (24, −616)) | 93 Administrative Offices | `w1570323567` `building=construction` | |
| North of Physics (≈ (−110, 500)) | 9 New Chemical Sciences Division (under construction) | `r9675593`, finished, unnamed | IPC, OC, SSCU shown here |
| West of ECE (≈ (−88, 196)) | open ground | `w1263542131` IDR Building, 30 m | RBCCPS and CiSTUP shown here |
| Airstrip, north | airstrip | construction area "IISc Medical School" (Bagchi-Parthasarathy IISc Hospital), `w1351252484` | not marked |
| Old quarters west of the hostels | 166 Quarters, 120 U Block | new hostels: BPCL Hostel, Jindal Hostel, C Block | |
| Aryabhata area (west) | 101 married apartments (low blocks) | plus `w1286609386` Aryabhatta Hostel, 12 storeys | |
| North-east corner | 158 Centenary Visitors House only | plus two 8-storey Postdoc Blocks | |
| Far south-east | part of 61 High Voltage | `w1034859476` Centre for Brain Research, 6 storeys | "CBR" shown there |

## Data problems spotted while overlaying (for the data agent)

- The big 2019 block south of Central Purchase (Hoysala Guest House no. 159, Cryogenic Technology no. 42, around (0…40, −440…−400)) is missing from OSM; the data build fills it with about eleven small Overture footprints (`o8737f151fa` is the largest, 1403 m²). They do not overlap OSM buildings (checked with a point-in-polygon test), but they are fragments of one or two real buildings, so they will look like a cluster of sheds. No name given: I could not tell which fragment is which.
- `w37974375` was auto-named "CiSTUP" from the nearest POI; it is the SID building (fixed in overrides).
- Buildings tagged `building=construction` are sites, not finished buildings: draw them as low construction plots, not as 2-storey blocks.

## Buildings vs aerial: the private review page (Dec 2026)

`ref/aerial/index.html` (git-ignored, open it at http://127.0.0.1:8777/ref/aerial/ with `npm run serve`): every building in `campus.json` as a card with its Google satellite crop and the same crop with the map's outline (yellow) and neighbours (cyan), Open Buildings 2.5D coverage, and links to the map, OSM and Google Maps. Made by the geo-reference skill's `review.py`; the imagery is look-only and must never be published or committed.

What it shows: many OSM outlines on campus are off in shape or place against the roofs: e.g. Amenities Hall `w346811776` sits beside the green-roofed hall it should cover, the Advanced Facility for Microscopy `w705794437` is drawn larger than its roof, the PD Block and Jawahar Visitors House (ref/landmarks.md §5b). 150 of 355 cards are flagged by the Open Buildings check, which also fires where trees hide a roof: a flag is a lead to look at, not a finding. A fix goes to OSM through a person who has checked it on the ground (`upstream.md`), not straight into `overrides.json` from Google imagery.

## Tender documents: counts and sizes the imagery can't give (Dec 2026)

**What to do:** search for the institute's own tender notices, e.g. "IISc <place> tender" or "<thing> site:iisc.ac.in". The tender PDFs at `iisc.ac.in/wp-content/uploads/...` include a **bill of quantities (BOQ)** that lists every item with its number and size.

**Reading them:** fetching the PDF returns raw bytes. Save it and extract the text locally (`pypdf` or `pdftotext -layout`), then go to the BOQ pages near the end.

**First use:** the Gymkhana floodlights. Tender IISc/Tender-ELE-4/2022-23 (Feb 2023), pages 79–82, gave the count, height and lamps of each mast: cricket 4 × 30 m, football 4 × 20 m, hockey 8 × 16 m. The aerial had shown only a few shadows. See `landmarks.md` §10.

**Caveats:**
- A tender is a plan, not proof the thing was built. Check it against the aerial or a photo; here the shadows matched.
- It gives no positions. Those still come from the aerial.

**Evidence mark:** [cited]; give the tender number and page.

**Worth trying next:** tenders for buildings (storeys, floor areas), roads (lengths, widths) and landscaping.
