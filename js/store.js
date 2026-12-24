// What the tablet remembers: the language, and for every picture which fields are coloured
// plus a small picture of it for the gallery. Everything lives in localStorage on the device.
const KEY = 'poezenkleuren.';

function get(k) { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } }
function set(k, v) { try { localStorage.setItem(KEY + k, v); return true; } catch (e) { return false; } }
function del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* nothing to do */ } }

export const getLang = () => get('lang');
export const setLang = (l) => set('lang', l);

/** { n: fields, d: coloured fields, f: which ones } or null. */
export function load(id) {
  try { return JSON.parse(get('save.' + id)); } catch (e) { return null; }
}
export function save(id, state, thumb) {
  if (!state.d) { del('save.' + id); del('thumb.' + id); return; }
  set('save.' + id, JSON.stringify(state));
  if (thumb) set('thumb.' + id, thumb);
}
export const thumb = (id) => get('thumb.' + id);
