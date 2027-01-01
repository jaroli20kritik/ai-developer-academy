// Progress store: {key: {v, t}} in localStorage, synced to a private per-user database when available.
const LS = 'aida-progress-v1';
let data = {}, db = null, path = '', listeners = [], queue = new Map(), flushing = false;
export let sync = 'this browser only';
try { data = JSON.parse(localStorage.getItem(LS)) || {}; } catch { data = {}; }
const persist = () => { try { localStorage.setItem(LS, JSON.stringify(data)); } catch { /* storage blocked: memory only */ } };
const emit = () => listeners.forEach(f => f());
export const onChange = f => listeners.push(f);
export const get = k => data[k]?.v ?? null;
export const keys = p => Object.keys(data).filter(k => k.startsWith(p) && data[k].v != null);
export const all = () => data;
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function set(k, v, studied = false) {
  data[k] = { v, t: Date.now() };
  if (db) { queue.set(k, data[k]); flush(); }
  if (studied && !get('study_' + today())) set('study_' + today(), true);
  persist();
}
async function flush() {
  if (flushing) return; flushing = true;
  while (queue.size) {
    const [k, rec] = queue.entries().next().value;
    try { await db.doc(`${path}/${k}`).set(rec); if (queue.get(k) === rec) queue.delete(k); sync = 'synced to your account'; }
    catch { sync = 'saved here, sync will retry'; setTimeout(flush, 15000); break; }
  }
  flushing = false;
}
/** Merges records; the newest timestamp wins for each key. */
export function merge(incoming) {
  let changed = false;
  for (const [k, r] of Object.entries(incoming)) {
    if (!/^[\w-]{1,80}$/.test(k) || !r || typeof r.t !== 'number' || !('v' in r)) continue;
    if (!data[k] || r.t > data[k].t) { data[k] = { v: r.v, t: r.t }; changed = true; }
  }
  if (changed) { persist(); emit(); }
  return changed;
}
export function pushAll() { if (db) { for (const [k, r] of Object.entries(data)) queue.set(k, r); flush(); } }

export async function connect() {
  if (!window.claude?.use) return;
  try {
    const [d, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = d && user && await user.id();
    if (!id) return;
    path = `data/users/${id}`;
    let first = true;
    d.collection(path).onSnapshot(snap => {
      const remote = {}; snap.docs.forEach(s => { remote[s.id] = s.data(); });
      merge(remote);
      if (first && !snap.metadata?.fromCache) {            // upload anything this device has that is newer
        first = false; db = d; sync = 'synced to your account';
        for (const [k, r] of Object.entries(data)) if (!remote[k] || remote[k].t < r.t) queue.set(k, r);
        flush(); emit();
      }
    }, () => { sync = 'this browser only'; emit(); });
  } catch { sync = 'this browser only'; }
}
