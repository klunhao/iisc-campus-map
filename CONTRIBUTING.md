# Contributing

Thanks for helping. Two kinds of help, two ways in. This is about the IISc map, the campus this repo publishes; its files are the IISc pack, `campuses/iisc/` (another campus has the same files in `campuses/<id>/`, see [PACKS.md](PACKS.md)).

## What you know about the campus (no code)

The map is built mostly from OpenStreetMap, so it is only as right as that data: a building may be missing, a shop pinned in the wrong place, or something shown that has since moved. If you know the campus, your correction is the fix.

On the map, tap **Contribute** (bottom left), or **Add details, a photo or a fix** on a place's card. Or open an issue here:

- [Something's missing or wrong](https://github.com/klunhao/iisc-campus-map/issues/new?template=place.yml): its name, where it is, what it is
- [Details or history](https://github.com/klunhao/iisc-campus-map/issues/new?template=story.yml): what happens there, timings, its story
- [A photo](https://github.com/klunhao/iisc-campus-map/issues/new?template=photo.yml)
- [What's on each floor](https://github.com/klunhao/iisc-campus-app/issues/new?template=floors.yml): rooms, labs and offices of a building, for the indoor maps (in iisc-campus-app)
- [An idea or a bug](https://github.com/klunhao/iisc-campus-map/issues/new?template=idea.yml)

Tips:

- Say how you know: a link, a photo, a sign you saw. Don't copy from the official IISc maps or other copyrighted material.
- Photos must be yours (shared under CC BY-SA 4.0) or already openly licensed. Uploading your own to [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Indian_Institute_of_Science) and sending the link is the cleanest way.

## Data changes (pull requests)

- Never invent or move buildings. Fix the place in [OpenStreetMap](https://www.openstreetmap.org) if it is wrong there, or add a line to `campuses/iisc/overrides.json` with a source, then run `npm run data`.
- **Adding a photo:** make it WebP, at most 640 px on the long side (macOS: `sips -Z 640 -s format png in.jpg --out t.png && cwebp -q 68 -metadata none t.png -o campuses/iisc/photos/<name>.webp`), and add it under the place's id in `campuses/iisc/photos.json`:

  ```json
  "w37931109": [
    { "src": "photos/library-front.webp", "w": 640, "h": 480, "caption": "The library", "year": 2022,
      "author": "Pravega", "license": "CC0", "source": "https://commons.wikimedia.org/wiki/File:…" }
  ]
  ```

  `src` is relative to `photos.json`. The id is in the page address when the place is selected (`&b=` or `&p=`). `license` is one of `CC0`, `CC BY 4.0`, `CC BY-SA 4.0` (or 3.0); `source` is the photo's page, where its licence can be checked.

## Code

See the README's Contributing section, `CONTRACT.md` and `PACKS.md`. Check a change with `node tools/shot.mjs "index.html?view=3d" .shots/check.png` and look at the result (add `&pack=<id>` for another campus).
