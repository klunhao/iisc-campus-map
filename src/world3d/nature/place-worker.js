// Tree placement off the main thread (owner: nature; started by place-async.js). In: { bytes }
// (campus.json as an ArrayBuffer). Out: packPlaced()'s message, or { error }.
import { placeNature } from './place.js';
import { packPlaced } from './place-pack.js';

self.onmessage = (e) => {
  try {
    const data = JSON.parse(new TextDecoder().decode(e.data.bytes));
    const { msg, transfer } = packPlaced(placeNature(data));
    self.postMessage(msg, transfer);
  } catch (err) {
    self.postMessage({ error: String((err && err.message) || err) });
  }
};
