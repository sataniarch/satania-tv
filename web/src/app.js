import { catalog, init as catalogInit, refresh, watch } from './catalog.js';
import { store } from './store.js';
import { $, clamp, fold, esc } from './util.js';
import { st, ui, fit, toast, modal, closeModal, modalKey, drawRail, hint, RAIL } from './ui.js';
import { nav, setRoot, build, focus, move, cur, clearFocus } from './nav.js';
import { initInput } from './input.js';
import { S, AFT } from './state.js';
import { views, searchResults } from './views.js';
import * as player from './player.js';

const LOGO = window.__LOGO || 'img/logo.webp'; window.__LOGO = LOGO;
const native = (f) => { try { if (window.TVNative && window.TVNative[f]) return window.TVNative[f](); } catch (e) {} };
let RP = 1, stack = [], exitAt = 0;
const appReady = () => requestAnimationFrame(() => requestAnimationFrame(() => native('appReady')));
const wantLong = () => S.screen === 'remotetest' || (!ui.md && !player.isOpen() && S.zone === 'main' && !!(cur() && cur().getAttribute('data-id')));
const MEDIA = ['playpause', 'play', 'pause', 'ff', 'rw', 'next', 'prev', 'stop'];

function applyPrefs() {
  const c = store.pref('calm'), auto = !!native('isLowRam') || (navigator.deviceMemory || 4) <= 2;
  st.classList.toggle('calm', c === 'auto' ? auto : !!c);
  st.style.setProperty('--mg', store.pref('margin') * 12 + 'px');
}

const zOf = (r) => nav.G[r] && nav.G[r].el.getAttribute('data-z');
const railIdx = () => Math.max(0, RAIL.map((x) => x[0]).indexOf(S.screen === 'about' ? 'settings' : S.screen));
const redrawRail = () => drawRail(S.screen === 'about' ? 'settings' : S.screen, S.zone === 'rail' ? RP : -1, player.np(), LOGO);
const hintBar = () => hint(S.zone, S.screen, stack.length > 0);

function draw() {
  const v = views[S.screen](), ct = nav.ct;
  ct.innerHTML = v.html;
  v.list ? ct.setAttribute('data-list', '1') : ct.removeAttribute('data-list');
  v.fixed ? ct.setAttribute('data-fixed', '1') : ct.removeAttribute('data-fixed');
  if (v.post) v.post(ct);
  build();
  if (S.screen === 'search') paintSearch();
  if (S.screen === 'remotetest') rtRender();
  redrawRail(); hintBar();
}

function go(screen, arg) {
  S.screen = screen; S.arg = arg || null; nav.key = screen + (arg || '');
  nav.ct._y = 0; nav.ct.style.transform = ''; draw();
  if (screen === 'remotetest') { S.zone = 'main'; st.classList.remove('rail-on'); redrawRail(); hintBar(); return; }
  if (!nav.G.length) return toRail();
  S.zone = 'main'; st.classList.remove('rail-on'); redrawRail();
  const m = nav.mem[nav.key] || { r: screen === 'archive' ? 1 : 0, c: 0 };
  focus(clamp(m.r, 0, nav.G.length - 1), m.c); hintBar();
}
const open = (s, a) => { stack.push([S.screen, S.arg]); go(s, a); };
function redraw() {
  const p = { r: nav.pos.r, c: nav.pos.c }, zone = S.zone, y = nav.ct._y;
  draw(); nav.ct._y = y;
  if (zone === 'main' && nav.G.length) focus(clamp(p.r, 0, nav.G.length - 1), p.c); else if (zone === 'rail') { redrawRail(); }
}

function paintSearch() {
  $('#qv').textContent = S.q; clearFocus();
  const p = { r: nav.pos.r, c: nav.pos.c };
  $('#rs').innerHTML = searchResults(); build();
  if (S.zone === 'main') { const r = clamp(p.r, 0, nav.G.length - 1); focus(r, p.c); }
}

function toRail() {
  clearFocus(); S.zone = 'rail'; RP = railIdx(); st.classList.add('rail-on'); redrawRail(); hintBar();
}

function dispatch(a, meta) {
  if (S.screen === 'remotetest' && !ui.md) { rtLog('→ action: ' + a); if (a === 'back') { const p = stack.pop(); go(p ? p[0] : 'settings', p ? p[1] : null); } return; }
  if (ui.md) return modalKey(a);
  if (MEDIA.indexOf(a) >= 0) { player.media(a); return; }
  if (player.isOpen()) return player.key(a);
  if (a === 'char') { if (S.screen === 'search' && S.zone === 'main' && /^[a-z0-9' -]$/i.test(meta.c)) { S.q += meta.c.toLowerCase(); paintSearch(); } return; }
  if (a === 'okLong' || (a === 'menu' && S.zone === 'main')) return quick();
  if (a === 'back' && meta && meta.key === 'Backspace' && S.screen === 'search' && S.zone === 'main' && S.q) { S.q = S.q.slice(0, -1); paintSearch(); return; }
  if (S.zone === 'rail') return railKey(a);
  mainKey(a);
}

function mainKey(a) {
  if (!nav.G.length) { if (a === 'back' || a === 'left') toRail(); return; }
  if (a === 'up' || a === 'down' || a === 'left' || a === 'right') {
    const r = move(a); if (r === true) return;
    if (r === 'left') { if (S.screen === 'search' && zOf(nav.pos.r) === '1') focus(2, 0); else toRail(); }
    else if (r === 'right' && S.screen === 'search' && zOf(nav.pos.r) === '0') { for (let i = 0; i < nav.G.length; i++) if (zOf(i) === '1') { focus(i, 0); break; } }
  } else if (a === 'ok') act(cur());
  else if (a === 'back') { if (stack.length) { const p = stack.pop(); go(p[0], p[1]); } else toRail(); }
}

function railKey(a) {
  const n = RAIL.length + (player.np() ? 1 : 0);
  if (a === 'up') RP = Math.max(0, RP - 1); else if (a === 'down') RP = Math.min(n - 1, RP + 1);
  else if (a === 'ok' || a === 'right') { if (RP >= RAIL.length) { player.resume(); return; } stack = []; go(RAIL[RP][0]); return; }
  else if (a === 'back') {
    if (Date.now() - exitAt < 2500) { if (window.TVNative && window.TVNative.exit) window.TVNative.exit(); else toast('In the app this closes it'); }
    else { exitAt = Date.now(); toast('Press Back again to exit'); }
    return;
  }
  redrawRail();
}

function ctx(el) {
  const row = el.closest('.row');
  return row.getAttribute('data-grid') ? S.ids : Array.prototype.map.call(row.querySelectorAll('[data-id]'), (e) => e.getAttribute('data-id'));
}
const playId = (id, ids, o) => { player.open(id, ids, o); redrawRail(); };

function act(el) {
  const a = el.getAttribute('data-a'), d = (k) => el.getAttribute('data-' + k);
  if (a === 'play') playId(d('id'), ctx(el));
  else if (a === 'playall') { if (S.ids.length) playId(S.ids[0], S.ids); }
  else if (a === 'pl') open('archive', d('p') || null);
  else if (a === 'nav') open(d('s'));
  else if (a === 'chip') { S.arg = d('p') || null; nav.key = 'archive' + (S.arg || ''); const c = nav.pos.c; draw(); focus(0, c); }
  else if (a === 'sort') { S.sort = { num: 'new', new: 'title', title: 'num' }[S.sort]; const c = nav.pos.c; draw(); focus(0, c); }
  else if (a === 'clearh') { store.clearHistory(); redraw(); toast('History cleared'); }
  else if (a === 'k') { const k = d('k'); if (k === 'clear') S.q = ''; else if (k === '⌫') S.q = S.q.slice(0, -1); else if (k.charAt(0) === '=' && k.length > 1) S.q = fold(k.slice(1)); else S.q += k; paintSearch(); }
  else if (a === 'set') setting(d('k'));
  else if (a === 'back') dispatch('back', {});
  else if (a === 'retry') boot();
}

function quick() {
  const el = cur(); if (!el || !el.getAttribute('data-id')) return;
  const id = el.getAttribute('data-id'), it = catalog.get(id), ids = ctx(el);
  const as = store.pref('mode') === 'audio';
  modal('<h3>No. ' + String(it.n).padStart(3, '0') + '</h3><p>' + esc(it.title) + '</p><p style="font:500 22px \'JetBrains Mono\',monospace;color:#8c8980">' + esc(it.pl.join(' · ')) + '</p>', [
    { l: 'Play', fn: () => playId(id, ids) },
    { l: 'Play from the start', fn: () => playId(id, ids, { fromStart: true }) },
    { l: store.isFav(id) ? 'Remove from favorites' : 'Add to favorites', fn: () => { const on = store.toggleFav(id); redraw(); toast(on ? 'Added to favorites' : 'Removed from favorites'); } },
    { l: as ? 'Play as video' : 'Play as audio only', fn: () => { store.setPref('mode', as ? 'video' : 'audio'); playId(id, ids, { fromStart: false }); } },
    { l: 'Go to “' + esc(it.pl[0] || 'Archive') + '”', fn: () => open('archive', it.pl[0] || null) }]);
}

function setting(k) {
  const cyc = (list, v, step) => list[(list.indexOf(v) + step + list.length) % list.length];
  if (k === 'mode') store.setPref('mode', store.pref('mode') === 'video' ? 'audio' : 'video');
  else if (k === 'after') store.setPref('after', cyc(Object.keys(AFT), store.pref('after'), 1));
  else if (k === 'calm') { store.setPref('calm', { auto: true, true: false, false: 'auto' }[String(store.pref('calm'))]); applyPrefs(); }
  else if (k === 'margin') { store.setPref('margin', (store.pref('margin') + 1) % 4); applyPrefs(); }
  else if (k === 'upd') { toast('Checking…', 8000); refresh().then((r) => report(r, true)); return; }
  else if (k === 'guide') return modal('<h3>Remote guide</h3><p>▲▼◀▶ move around. OK opens or plays. Back goes up one level. Hold OK on a meditation for more actions.</p><p>While playing: ◀▶ skip 10 s (hold to go faster), ▲▼ show the controls. Back hides them, then leaves the player. Play/Pause, Next and Previous keys work too.</p>', [{ l: 'Close' }]);
  else if (k === 'about') return open('about');
  else if (k === 'rtest') return open('remotetest');
  else if (k === 'clear') return modal('<h3>Clear saved data?</h3><p>Favorites, history and saved positions will be removed from this device.</p>', [{ l: 'Cancel' }, { l: 'Clear everything', fn: () => { store.clearAll(); redraw(); toast('Saved data cleared'); } }]);
  else return;
  redraw();
}

const rt = { lines: [], last: 0, t0: 0 };
function rtAdd(kind, head, info, key) {
  const n = Math.round(performance.now());
  if (n - rt.last > 1500) rt.t0 = n;
  rt.last = n;
  const at = n - rt.t0, L = rt.lines, l = L[L.length - 1];
  if (kind === 'U' && l && l.kind === 'D' && l.key === key) {
    L.pop(); const p = L[L.length - 1];
    if (p && p.kind === 'P' && p.key === key) { p.n++; p.end = at; p.lastInfo = info; }
    else L.push({ kind: 'P', head: 'DOWN+UP ' + head.split(' ').pop(), info, lastInfo: info, key, n: 1, at, end: at });
  } else if (l && l.kind === kind && l.key === key) { l.n++; l.end = at; l.lastInfo = info; }
  else L.push({ kind, head, info, lastInfo: info, key, n: 1, at, end: at });
  if (L.length > 15) L.shift();
  rtRender();
}
function rtRender() {
  const el = $('#rtlog'); if (!el || S.screen !== 'remotetest') return;
  el.textContent = rt.lines.map((l) => '+' + String(l.at).padStart(5) + ' ms  ' + l.head + (l.info ? '  ' + l.info : '') +
    (l.n > 1 ? '   ×' + l.n + ' until +' + l.end + ' ms' + (l.lastInfo && l.lastInfo !== l.info ? ', last: ' + l.lastInfo : '') : '')).join('\n');
}
function rtLog(head) { rtAdd('A', head, '', 'A' + head); }
function rawLog(k, a, m) {
  if (S.screen !== 'remotetest') return;
  m = m || {};
  const ime = m.fl !== undefined && (m.fl & 0x12) !== 0;
  const info = m.src === 'dom' ? '(keyboard in a browser)' : m.rc !== undefined
    ? 'rc=' + m.rc + ' dev=' + m.dev + ' fl=' + m.fl + (ime ? ' [IME copy]' : '') + (k === 'U' ? ' held=' + m.dt + 'ms' : '') : '(app)';
  rtAdd(k, (k === 'D' ? 'DOWN ' : 'UP ') + a, info, a + '|' + m.dev + '|' + m.fl);
}

function report(r, manual) {
  if (r.status === 'updated') {
    toast(r.added ? r.added + ' new meditation' + (r.added > 1 ? 's' : '') + ' added' : 'Catalog updated');
    if (!player.isOpen() && !ui.md && S.screen !== 'search' && S.screen !== 'about') redraw();
  } else if (manual) toast(r.status === 'error' ? 'Could not check for updates. Is the TV online?' : 'Catalog is up to date · ' + catalog.list.length + ' meditations');
}

views.fatal = () => ({ html: '<h1 class="pt">Cannot reach the archive</h1><p class="ps">' + esc(S.err || '') + '</p><div class="row"><div class="f chip" data-a="retry">Try again</div></div>', fixed: true });

async function boot() {
  $('#ct').innerHTML = '<p class="ps">Opening the vault…</p>';
  let ok = await catalogInit();
  if (!ok) { const r = await refresh(); ok = catalog.loaded; if (!ok) { S.err = r.message || 'No connection'; S.screen = 'fatal'; draw(); S.zone = 'main'; focus(0, 0); appReady(); return; } }
  stack = []; go('home'); appReady();
  refresh().then((r) => report(r, false));
}

setRoot(); fit(); applyPrefs();
let rz; addEventListener('resize', () => { fit(); clearTimeout(rz); rz = setTimeout(() => { if (catalog.loaded && !player.isOpen() && S.screen !== 'search') redraw(); }, 150); });
document.addEventListener('visibilitychange', () => { if (document.hidden) player.onHide(); });
addEventListener('pagehide', () => player.persist());
player.init({ onLeave: () => { redrawRail(); if (S.zone === 'main' && nav.G.length) { const p = nav.pos; focus(p.r, p.c); } } });
setInterval(() => { if (S.zone === 'rail' || player.np()) redrawRail(); }, 1000);
initInput(dispatch, { wantLong, raw: rawLog });
watch((r) => report(r, false));
boot();
