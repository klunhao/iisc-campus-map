// Pictograms for the 2D map's labels (owner: map2d): little elevation drawings that stand on
// the map like the landmarks of a travel poster. The drawings are a campus pack's own
// (campuses/<id>/landmarks/, its module's `icons(name)`, PACKS.md); which place carries which is
// style.json `labels.icons`. A pack without any simply has names and no drawings.
//
//   icon(name) -> { w, h, svg } | null    size in px around the base centre, and the SVG markup
import { landmarksNow } from '../world3d/landmarks/load.js';

export function icon(name) {
  const lm = landmarksNow();
  return typeof lm.icons === 'function' ? lm.icons(name) || null : null;
}
