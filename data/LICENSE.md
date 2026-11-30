# Data licence

The code in this repository is MIT licensed (see `/LICENSE`). The data is not:

- `data/raw/osm_campus.json`, `data/raw/osm_context.json` and everything built from them (`data/campus.json`) are © OpenStreetMap contributors, available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See https://www.openstreetmap.org/copyright.
- `data/raw/overture_bld.geojson` comes from [Overture Maps](https://overturemaps.org/) buildings, which are also ODbL (they include OpenStreetMap data).
- `data/overrides.json` holds hand-checked corrections (names, heights counted from photos, gate names read from the official IISc maps). It is part of the same database and shared under the ODbL too.

If you publish `data/campus.json` or a database made from it, keep it under the ODbL and credit "© OpenStreetMap contributors". The map shows that credit on screen; keep it visible.
