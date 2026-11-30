// Tree placement off the main thread (owner: nature; started by place-async.js). In: { bytes,
// pack } (campus.json as an ArrayBuffer; the campus pack's id, config and style, which the
// planting rules read). Out: packPlaced()'s message, or { error }.
import { placeNature } from './place.js';
import { pack } from '../../pack.js';
import { packPlaced } from './place-pack.js';

self.onmessage = (e) => {
  try {
    if (e.data.pack) Object.assign(pack, e.data.pack);
    const data = JSON.parse(new TextDecoder().decode(e.data.bytes));
    const { msg, transfer } = packPlaced(placeNature(data));
    self.postMessage(msg, transfer);
  } catch (err) {
    self.postMessage({ error: String((err && err.message) || err) });
  }
};
