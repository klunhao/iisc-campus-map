# Sarvam and the hostel neighbourhood

[Open the neighbourhood locally](http://127.0.0.1:8777/models.html?collection=Custom&m=astra-sarvam&v=area&d=full). Choose a Visit entry in the camera menu for a close-up. Trees use the campus canopy grid and the map's species rules. Turn them off to inspect the roofs. The grid measures cover, so individual trunks and species remain estimates. See [tree sources](tree-references.md).

![Offline renders from the eight close-up cameras](sarvam-closeups.jpg)

The rows show Sarvam and New Boys Hostel, Ashwini and Bharani, Rohini and Mess C/D, then Krithika and N-Block. These geometry checks use simplified lighting.

## Reference register

- [IISc Connect, Food for Thought](https://connect.iisc.ac.in/2021/03/food-for-thought/) documents the food court and includes the Sai South Grand photograph. Use the article as a dated reference for the dining area.
- [IISc 2019 commercial spaces RFP](https://iisc.ac.in/wp-content/uploads/2019/07/DR_Jayaprakash_-RFP_commercial_spaces_SARVAM_complex-final.pdf) records proposed uses, including juice and laundry. It cannot establish today's tenants.
- [CSA information brochure, pp. 23–24](https://www.csa.iisc.ac.in/newweb/wp-content/uploads/2024/03/Information-Brochure-2023.pdf#page=23) lists services including copying, pharmacy, dry cleaning and night food.
- [IISc location entry for Sarvam Hall](https://www.iisc.ac.in/locations/sarvam-hall-above-juice-centre-near-new-boys-hostel/) places the hall above the juice centre. Its precise location along the roof remains uncertain.
- [Rohini video](https://www.youtube.com/watch?v=9F1yLvPTJZc) is a lead for a future check. No measurements were inferred from it.
- [Existing project reference notes](../ref/models.md) record the visual observations from visitor photos, hostel tours and aerial views. The Astra studies build on these observations. No third-party photos or video frames are bundled here.

## What the geometry uses

Map coordinates are metres east and north of the campus origin. Footprints and points are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Local shop positions use a 57.4° rotation around (−334.48, −366.28).

| Place | Model evidence | Unconfirmed details |
| --- | --- | --- |
| Sarvam, w700366989 | Stationery (−331.86, −380.49) and Xerox (−321.32, −361.55) pin opposite ends of the shop row. The earlier visual notes record five roof lights, round columns and an Amul counter. | Shop widths, lettering, porch and upper hall position. The barber point is near the south end but its frontage is unresolved. |
| Shops across the lane | Frank Ross Pharma (−320.09, −386.48) falls within w700366991. The second building is w700366990. | Laundry in the second building is inferred. Colours, cross and shutters are illustrative. |
| New Boys Hostel | The earlier tour notes describe the pergola, stone entrance, timber lattice and plaque. | Entrance depth, grid and exact lettering. |
| Ashwini and Bharani | Round courts in paired wings. Ashwini footage records a named entrance, steps, rails and round columns. | Bharani borrows Ashwini's entrance treatment. Court depths and doorway placement need ground photos. |
| Rohini | West gateway, blue board, red forecourt and cycle parking. | Sign dimensions and parking layout. |
| Mess C and D | North balcony, timber lattice, pergola and approach between cycle stands. | Ground-floor treatment and lattice spacing. |
| Krithika, N-Block, Kaveri | C-shaped roof with two finishes, Y-shaped wings beside a footpath, and an angled apartment footprint respectively. | Gallery depth, entrance side, apartment floors and finishes. |
| Other neighbours | Existing Mrigasira, BPCL, Jindal, U Block and New Girls Hostel studies retain their original evidence. | Their notes are in the model library. Grey masses in the neighbourhood are context only. |

The old water-tank estimate (−250.5, −413) overlaps Ashwini's southern court. The OSM water-tower point (−370.81, −341.19) is well away from it. The original study remains available with its old tank. The detailed model omits the tank pending confirmation.

## Comparison map

The OSM button opens a separate pack built by `tools/osm-baseline.mjs` from the same saved OSM campus and context snapshot. It omits local edits, Overture fill, bespoke landmarks and the measured canopy layer. The renderer still supplies materials, vegetation and missing heights. This is a reproducible baseline, not a historical survey.
