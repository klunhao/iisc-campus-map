# Changelog

Each release is a git tag `v<version>`. The code's own changes are in [campus-map-engine's changelog](https://github.com/klunhao/campus-map-engine/blob/main/CHANGELOG.md).

## Unreleased

- A new look, the signboard: plain panels, the 2D map as a printed plan, dark mode, calmer nights (engine 0.5.0).
- The painted look the map had before stays, as it was, at `ghibli/`: help, Look, Ghibli (`tools/ghibli.mjs`).
- Where you are, live, and walking directions to any place, step by step.
- Explore at street level, as a student on foot, by bicycle or on a skateboard, from behind or through their eyes, with a minimap. Jumps on foot, by bicycle and on the board, and tricks in the air.
- Much lighter on phones: less to draw, quicker to load, and Explore starts soon after the tap.
- Shuttle times: all six Transvahan lines.
- Departments as listed now, old names in search, city bus stops, ATMs by bank.

## 0.4.0 (2026-12-02)

**This repo is now IISc's part only.** The code that draws the map moved to [campus-map-engine](https://github.com/klunhao/campus-map-engine), which makes maps of any campus; this repo keeps the IISc pack (`campuses/iisc/`), the app's name and icons, and pins the engine (v0.4.0). The site, its address and an installed app stay the same.

New on the map (from the engine):
- Any time of day in 3D: the real sun over Bengaluru, dusk, night with lit windows and street lights; a day dial to turn it (a wheel on phones, a watch on desktop); `?time=HH:MM`.
- Install it as an app: opens offline, offers Reload when updated.
- Phones: search and 3D/2D at the bottom; buttons on the left or right in settings.
- "Help map the campus": what's missing and what's wrong asked apart, with pins on the map; photos from visitors.

IISc data:
- Buildings and places from the 2016 official map; numbers from the 2019 map's index.
- From visitors: the Animal Research Complex and the Centre for Infectious Disease Research had their names swapped in OSM; S-Block is a boys' hostel; CPDM is one storey.
- The football team's photo on the Gymkhana football ground, used with permission.
- Fixes ready to send to OpenStreetMap: `campuses/iisc/upstream.md`.

## 0.3.1 (2026-11-30)

- Clearer wording for contributing; the form shows the chosen topic.

## 0.3.0 (2026-11-30)

- Photos in the info card (openly licensed, credited).
- "Help make this map": a panel and a sticker for corrections and photos.

## 0.2.0 (2026-11-30)

- The first release: an illustrated 3D world and 2D map of IISc from OpenStreetMap, drawn entirely in code.
- Map key and index; buildings coloured by use.
