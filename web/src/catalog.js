import { CONFIG } from './config.js';
import { store } from './store.js';
import { fold, pad3, hash, withTimeout } from './util.js';

const okUrl = (u) => typeof u === 'string' && /^https?:\/\//.test(u);
const listeners = [];
let busy = false;

export const catalog = {
  items: [], list: [], byId: {}, playlists: [], count: {}, loaded: false, lastCheck: 0, playing: false,
  thumb: (it) => CONFIG.BASE + 'assets/thumbs/' + pad3(it.n) + '.webp',
  onChange: (fn) => listeners.push(fn),
  get: (id) => catalog.byId[id],
  search(tokens, playlist, sort) {
    let l = catalog.list.filter((m) => (!playlist || m.pl.indexOf(playlist) >= 0) && tokens.every((t) => m.hay.indexOf(t) >= 0));
    if (sort === 'new') l = l.slice().reverse();
    else if (sort === 'title') l = l.slice().sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));
    return l;
  }
};

export function parse(m, a, d) {
  const med = JSON.parse(m);
  if (!Array.isArray(med)) throw new Error('meditations.json is not a list');
  let arch = []; try { const x = JSON.parse(a); if (Array.isArray(x)) arch = x; } catch (e) {}
  let dur = {}; try { dur = JSON.parse(d) || {}; } catch (e) {}
  const video = {}, audio = {};
  arch.forEach((w) => { if (w && w.id) { if (okUrl(w.url)) video[w.id] = w.url; if (okUrl(w.audio)) audio[w.id] = w.audio; } });
  const seen = {}, items = [];
  med.forEach((e, i) => {
    if (!e || typeof e.id !== 'string' || !e.id || typeof e.title !== 'string' || !e.title.trim() || seen[e.id]) return;
    seen[e.id] = 1;
    const pl = Array.isArray(e.playlists) ? e.playlists.filter((x) => typeof x === 'string' && x) : [];
    items.push({ id: e.id, n: i + 1, title: e.title.trim(), pl, video: video[e.id] || '', audio: audio[e.id] || '', hay: fold(e.title + ' ' + pl.join(' ')) });
  });
  if (!items.length) throw new Error('catalog is empty');
  return { items, dur };
}

function apply(p) {
  catalog.items = p.items;
  catalog.list = p.items.filter((i) => i.video || i.audio);
  catalog.byId = {}; catalog.items.forEach((i) => { catalog.byId[i.id] = i; });
  catalog.count = {}; catalog.playlists = [];
  catalog.list.forEach((i) => i.pl.forEach((n) => { if (!(n in catalog.count)) { catalog.count[n] = 0; catalog.playlists.push(n); } catalog.count[n]++; }));
  catalog.loaded = true;
  store.seedDurations(p.dur);
  const ids = catalog.list.map((i) => i.id), known = store.known();
  let added = [];
  if (known.length) { const ks = {}; known.forEach((k) => { ks[k] = 1; }); added = ids.filter((id) => !ks[id]); added.forEach((id) => store.markNew(id)); }
  store.setKnown(ids);
  return added.length;
}

const getText = async (f) => {
  const r = await withTimeout(fetch(CONFIG.BASE + f, { cache: 'no-cache' }), CONFIG.FETCH_TIMEOUT);
  if (!r.ok) throw new Error(f + ' → HTTP ' + r.status);
  return r.text();
};

export async function init() {
  const c = store.catCache();
  if (c) {
    try { apply(parse(c.m, c.a, c.d)); return true; }
    catch (e) { store.setCatCache(null); }
  }
  try {
    const s = window.__SEED || {
      m: await (await fetch('seed/meditations.json')).text(),
      a: await (await fetch('seed/webarchive.json')).text(),
      d: await (await fetch('seed/durations.json')).text()
    };
    const n = { m: s.m, a: s.a, d: s.d, sig: hash(s.m + s.a + s.d) };
    apply(parse(n.m, n.a, n.d)); store.setCatCache(n); return true;
  } catch (e) { return false; }
}

export async function refresh() {
  if (busy) return { status: 'busy' };
  busy = true; catalog.lastCheck = Date.now();
  try {
    const prev = store.catCache() || {};
    const [m, a, d] = await Promise.all([getText(CONFIG.FILES.med), getText(CONFIG.FILES.arch).catch(() => null), getText(CONFIG.FILES.dur).catch(() => null)]);
    const t = { m, a: a != null ? a : prev.a || '[]', d: d != null ? d : prev.d || '{}' };
    const p = parse(t.m, t.a, t.d);
    t.sig = hash(t.m + t.a + t.d);
    if (catalog.loaded && prev.sig === t.sig) return { status: 'same' };
    const added = apply(p); store.setCatCache(t);
    listeners.forEach((fn) => fn({ added }));
    return { status: 'updated', added };
  } catch (e) { return { status: 'error', message: String(e && e.message || e) }; }
  finally { busy = false; }
}

export function watch(onResult) {
  const run = async () => { const r = await refresh(); if (onResult) onResult(r); };
  const due = (gap) => !document.hidden && !catalog.playing && Date.now() - catalog.lastCheck >= gap;
  setInterval(() => { if (due(CONFIG.CHECK_EVERY)) run(); }, 60e3);
  document.addEventListener('visibilitychange', () => { if (due(CONFIG.CHECK_MIN_GAP)) run(); });
}
