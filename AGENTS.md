# Working on the IISc map

This repo is the IISc pack, `campuses/iisc/`, for [campus-map-engine](https://github.com/klunhao/campus-map-engine) (in `node_modules/campus-map-engine`, often linked to a local checkout). The engine's `AGENTS.md` is the guide: its steps 4 and 5 (fix the data, tune the look) and 4c (visitor feedback) are the work here, with `npx campus` for `node tools/campus.mjs` and `npx campus-shot` for `node tools/shot.mjs`. Formats are in the engine's `PACKS.md`.

The loop after every change: `npm run build`, then `npm run check` (green when both pass), then a shot you look at.

Where a change goes:

- **IISc facts and looks** (a name, a building type, a height, a photo, a landmark model, colours): here, in `campuses/iisc/`, each with its `source`.
- **Anything that would help every campus** (a tool, a check, a pipeline step, a rendering rule, a UI control): in the engine, kept campus-agnostic, and tried on IISc and one example pack. Say in your report that it went there.

The repo is public: a visitor appears only as "a visitor", never by name, email or photo link. Never upload to OpenStreetMap yourself: `npx campus upstream iisc` lists the fixes for a person to send.
