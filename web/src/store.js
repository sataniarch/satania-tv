const P = 'satv:', mem = {};
const rd = (k, d) => { try { const r = localStorage.getItem(P + k); if (r !== null) return JSON.parse(r); } catch (e) {} return k in mem ? mem[k] : d; };
const wr = (k, v) => { mem[k] = v; try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} };

const DEF = { mode: 'video', after: 'next', calm: 'auto', margin: 0, speed: 1 };
let prefs = Object.assign({}, DEF, rd('prefs', {}));
let favs = rd('favs', []), pos = rd('pos', {}), hist = rd('hist', []), dur = rd('dur', {});
let known = rd('known', []), fresh = rd('new', {});

export const store = {
  pref: (k) => prefs[k],
  setPref(k, v) { prefs[k] = v; wr('prefs', prefs); },

  isFav: (id) => favs.indexOf(id) >= 0,
  favs: () => favs.slice(),
  toggleFav(id) { favs = favs.indexOf(id) >= 0 ? favs.filter((x) => x !== id) : [id].concat(favs); wr('favs', favs); return favs.indexOf(id) >= 0; },

  position: (id) => pos[id] || null,
  savePosition(id, t, d) { pos[id] = { t: Math.floor(t), d: isFinite(d) ? Math.floor(d) : 0, at: Date.now() }; wr('pos', pos); },
  clearPosition(id) { if (pos[id]) { delete pos[id]; wr('pos', pos); } },
  resumeAt(id) { const p = pos[id]; return p && p.t > 5 && (!p.d || p.t < p.d - 20) ? p.t : 0; },
  fraction(id) { const p = pos[id], d = (p && p.d) || dur[id] || 0; return !p || !d || p.t < 30 || p.t >= d - 30 ? 0 : p.t / d; },
  continueIds() {
    return Object.keys(pos).filter((id) => pos[id].t >= 30 && (!pos[id].d || pos[id].t < pos[id].d - 30)).sort((a, b) => pos[b].at - pos[a].at);
  },

  duration: (id) => dur[id] || (pos[id] && pos[id].d) || 0,
  learnDuration(id, s) { if (isFinite(s) && s > 0 && dur[id] !== Math.floor(s)) { dur[id] = Math.floor(s); wr('dur', dur); } },
  seedDurations(map) { let c = false; for (const id in map) if (!dur[id] && map[id] > 0) { dur[id] = Math.floor(map[id]); c = true; } if (c) wr('dur', dur); },

  history: () => hist.slice(),
  pushHistory(id) { hist = [id].concat(hist.filter((x) => x !== id)).slice(0, 40); wr('hist', hist); },
  clearHistory() { hist = []; wr('hist', hist); },
  clearAll() { favs = []; pos = {}; hist = []; wr('favs', favs); wr('pos', pos); wr('hist', hist); },

  known: () => known,
  setKnown(ids) { known = ids; wr('known', known); },
  markNew(id) { fresh[id] = Date.now(); wr('new', fresh); },
  unmarkNew(id) { if (fresh[id]) { delete fresh[id]; wr('new', fresh); } },
  isNew(id, days) { return !!fresh[id] && Date.now() - fresh[id] < days * 864e5; },

  catCache: () => rd('cat', null),
  setCatCache(v) { wr('cat', v); }
};
