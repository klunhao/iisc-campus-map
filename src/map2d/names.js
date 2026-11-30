// Place names as the maps write them (owner: map2d; the 3D labels use it too). A campus adds
// its own name to many of its places ("Gymkhana, Uni", "Uni Main Gate"); the pack lists those
// words in config.json `dropFromNames`, and the labels leave them out.
import { pack } from '../pack.js';

let made = null, madeFor = null;
function patterns() {
  const words = (pack.config?.dropFromNames || []).filter((w) => typeof w === 'string' && w.trim());
  const key = words.join('|');
  if (made && madeFor === key) return made;
  madeFor = key;
  const alt = words.map((w) => w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return (made = alt ? { tail: new RegExp(`\\s*,\\s*(?:${alt})$`, 'i'), head: new RegExp(`^(?:${alt})\\s+`, 'i') } : { tail: null, head: null });
}
/** "Gymkhana, Uni" -> "Gymkhana" */
export const dropTail = (name) => { const { tail } = patterns(); return tail ? name.replace(tail, '') : name; };
/** "Uni Main Gate" -> "Main Gate" */
export const dropHead = (name) => { const { head } = patterns(); return head ? name.replace(head, '') : name; };
