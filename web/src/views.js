import qrcode from 'qrcode-generator';
import { CONFIG } from './config.js';
import { catalog } from './catalog.js';
import { store } from './store.js';
import { virtual } from './nav.js';
import { ui } from './ui.js';
import { S, AFT, MARGINS } from './state.js';
import { esc, pad3, fmt, ic, fold, clamp } from './util.js';

const playable = (id) => { const i = catalog.byId[id]; return i && (i.video || i.audio) ? i : null; };
const idsToItems = (ids) => ids.map(playable).filter(Boolean);
export const cols = () => clamp(Math.floor((ui.SW - 178) / 432), 3, 6);
const pcols = () => clamp(Math.floor((ui.SW - 178) / 344), 3, 7);

function card(it) {
  const f = store.fraction(it.id), d = store.duration(it.id);
  return '<div class="f card" data-a="play" data-id="' + esc(it.id) + '"><div class="th"><div class="ph"><b>' + pad3(it.n) + '</b></div>' +
    '<img src="' + esc(catalog.thumb(it)) + '" alt="" decoding="async" onerror="this.style.display=\'none\'">' +
    (store.isNew(it.id, CONFIG.NEW_DAYS) ? '<span class="nw">NEW</span>' : '') + (store.isFav(it.id) ? '<span class="hv">' + ic('heart') + '</span>' : '') +
    (d ? '<span class="du">' + fmt(d) + '</span>' : '') + (f ? '<div class="pg"><i style="width:' + f * 100 + '%"></i></div>' : '') +
    '</div><div class="nm">No. ' + pad3(it.n) + '</div><div class="tt">' + esc(it.title) + '</div></div>';
}
const car = (h) => '<div class="row car"><div class="track">' + h + '</div></div>';
const sec = (t, b) => '<div class="sec"><h2 class="rt">' + t + '</h2>' + b + '</div>';
const head = (t, s) => '<h1 class="pt">' + esc(t) + '</h1><p class="ps">' + esc(s) + '</p>';

function vgrid(items, n, fn) {
  let h = ''; const rows = Math.ceil(items.length / n);
  for (let k = 0; k < rows; k++) h += '<div class="row vrow" data-grid="1" data-k="' + k + '"></div>';
  return { h, post(ct) {
    Array.prototype.forEach.call(ct.querySelectorAll('.vrow'), (el) => {
      const s = items.slice(el.getAttribute('data-k') * n, el.getAttribute('data-k') * n + n);
      virtual(el, s.length, () => s.map(fn).join(''));
    });
  } };
}

export const views = {
  home() {
    let h = '';
    const cont = idsToItems(store.continueIds()).slice(0, 12);
    if (cont.length) h += sec('Continue listening', car(cont.map(card).join('')));
    h += sec('New in the archive', car(catalog.list.slice(-8).reverse().map(card).join('')));
    CONFIG.FEATURED.forEach((p) => {
      const l = catalog.list.filter((m) => m.pl.indexOf(p) >= 0);
      if (l.length) h += sec(esc(p), car(l.slice(0, 9).map(card).join('') + '<div class="f more" data-a="pl" data-p="' + esc(p) + '">See all ' + l.length + '</div>'));
    });
    return { html: h };
  },

  archive() {
    const p = S.arg, l = catalog.search([], p, S.sort); S.ids = l.map((i) => i.id);
    const names = CONFIG.FEATURED.filter((n) => catalog.count[n]); if (p && names.indexOf(p) < 0) names.push(p);
    const so = { num: 'Archive order', new: 'Newest first', title: 'Title A–Z' };
    let h = head(p || 'Archive', (p ? 'Playlist · ' : '') + l.length + ' meditations');
    h += '<div class="row car"><div class="track"><div class="f chip solid" data-a="playall">' + ic('play') + 'Play all</div><div class="f chip' + (p ? '' : ' sel') + '" data-a="chip" data-p="">All</div>' +
      names.map((n) => '<div class="f chip' + (n === p ? ' sel' : '') + '" data-a="chip" data-p="' + esc(n) + '">' + esc(n) + '</div>').join('') +
      '<div class="f chip dash" data-a="nav" data-s="playlists">All playlists</div><div class="f chip" data-a="sort">Sort: ' + so[S.sort] + '</div></div></div>';
    const g = vgrid(l.map((i) => i), cols(), card);
    return { html: h + g.h, post: g.post };
  },

  playlists() {
    const a = [{ n: 'All', c: catalog.list.length, a: '', v: 0 }].concat(catalog.playlists.map((n, i) => ({ n, c: catalog.count[n], a: n, v: i + 1 })));
    let h = head('Playlists', catalog.playlists.length + ' collections · a meditation may belong to more than one'); const k = pcols();
    for (let i = 0; i < a.length; i += k) h += '<div class="row" data-grid="1">' + a.slice(i, i + k).map((x) =>
      '<div class="f pl" data-a="pl" data-p="' + esc(x.a) + '"><small>' + (x.v ? 'Vol. ' + String(x.v).padStart(2, '0') : 'Everything') + '</small><span>' + esc(x.n) + '</span><small>' + x.c + ' meditation' + (x.c === 1 ? '' : 's') + '</small></div>').join('') + '</div>';
    return { html: h };
  },

  library() {
    const s = (t, items, empty) => sec(t, items.length ? car(items.map(card).join('')) : '<p class="em">' + empty + '</p>');
    const hist = idsToItems(store.history()).slice(0, 20);
    return { html: head('Library', 'Stored on this device only') +
      s('Continue listening', idsToItems(store.continueIds()).slice(0, 12), 'Nothing in progress. Start a meditation and it will wait here.') +
      s('Favorites', idsToItems(store.favs()), 'No favorites yet. Hold OK on any meditation and choose Add to favorites.') +
      s('Recently played', hist, 'Nothing played yet.') +
      (hist.length ? '<div class="row car"><div class="track"><div class="f chip" data-a="clearh">Clear history</div></div></div>' : '') };
  },

  settings() {
    const calm = store.pref('calm');
    const r = [['mode', 'Playback', store.pref('mode') === 'video' ? 'Video' : 'Audio only'], ['after', 'When a meditation ends', AFT[store.pref('after')]],
      ['calm', 'Calm mode (no animations)', calm === 'auto' ? 'Auto' : calm ? 'On' : 'Off'], ['margin', 'Screen margins', MARGINS[store.pref('margin')]],
      ['upd', 'Check for new meditations', catalog.list.length + ' in catalog'], ['guide', 'Remote guide', '›'], ['rtest', 'Remote test', '›'], ['about', 'About the archive', '›'],
      ['clear', 'Clear favorites and history', ''], ['ver', 'Version', CONFIG.VERSION]];
    return { html: head('Settings', 'Satania Archive for Android TV') + r.map((x) => '<div class="row"><div class="f set" data-a="set" data-k="' + x[0] + '"><span>' + x[1] + '</span><b>' + x[2] + '</b></div></div>').join(''), list: true };
  },

  search() {
    const k = ['abcdefg', 'hijklmn', 'opqrstu', "vwxyz'-", '1234567890'];
    let h = '<div class="sp1"><div class="q">' + ic('search') + '<span id="qv"></span><i class="cr"></i></div><div class="keys">';
    k.forEach((r) => { h += '<div class="row" data-z="0">' + r.split('').map((c) => '<div class="f key" data-a="k" data-k="' + c + '">' + c + '</div>').join('') + '</div>'; });
    h += '<div class="row" data-z="0"><div class="f key w" data-a="k" data-k=" ">space</div><div class="f key w" data-a="k" data-k="⌫">delete</div><div class="f key w" data-a="k" data-k="clear">clear</div></div></div>';
    const quick = CONFIG.FEATURED.slice(0, 4);
    h += '<p class="ps" style="margin:22px 0 12px">Quick search</p><div class="row" data-z="0">' + quick.map((n) => '<div class="f chip" data-a="k" data-k="=' + esc(n) + '">' + esc(n) + '</div>').join('') + '</div></div><div class="rp" id="rs"></div>';
    return { html: h, fixed: true };
  },

  remotetest() {
    return { html: head('Remote test', 'Press and hold any button. Each line is what the TV sent, and what the app made of it. Back leaves.') + '<pre class="rtlog" id="rtlog"></pre>', fixed: true };
  },

  about() {
    const links = [['YouTube', 'youtube.com/@The_Satania_Archive', 'https://www.youtube.com/@The_Satania_Archive/'], ['Telegram', 't.me/The_Satania_Archive', 'https://t.me/The_Satania_Archive'],
      ['Rumble', 'rumble.com/c/c-7938906', 'https://rumble.com/c/c-7938906'], ['Telegram Archive', 't.me/The_Satania_Archive_Meditations', 'https://t.me/The_Satania_Archive_Meditations'],
      ['Internet Archive', 'archive.org/details/satania_archive', 'https://archive.org/details/satania_archive'], ['Proton Email', 'thesatania@proton.me', 'mailto:thesatania@proton.me']];
    const qr = (t) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); };
    return { html: '<div class="about"><div class="ab-l"><img class="ab-logo" src="' + window.__LOGO + '" alt=""><h1 class="pt">SATANIA ARCHIVE</h1><p class="ps">The Light and The Darkness</p>' +
      '<p><strong>Satania Archive</strong> is an independent, fan-run collection of Satania\'s meditations — voice, breath, and silence, addressed at once to the light and to the darkness within. We do not create these recordings. We preserve them.</p>' +
      '<p>The archive is maintained by anonymous keepers from the community. We are not affiliated with the original creator and do not speak on their behalf — we simply guard what could have been lost.</p>' +
      '<p class="nt">An archive of Satania\'s meditations. The original channel has been blocked by YouTube. We preserve the legacy. Ave Satanas!</p></div>' +
      '<div class="ab-r"><h2 class="rt">Elsewhere</h2><p class="ps">Scan with your phone</p><div class="qrs">' + links.map((x) => '<div class="qri"><div class="qr">' + qr(x[2]) + '</div><b>' + x[0] + '</b><span>' + esc(x[1]) + '</span></div>').join('') + '</div></div></div>' +
      '<div class="row"><div class="f chip" data-a="back">' + ic('prev') + 'Back to settings</div></div>', fixed: true };
  }
};

export const AFT_KEYS = Object.keys(AFT);

export function searchResults() {
  const t = fold(S.q).split(/\s+/).filter(Boolean), l = t.length ? catalog.search(t, null, 'num') : [];
  S.ids = l.map((i) => i.id);
  return '<p class="ps" style="margin-top:0">' + (t.length ? (l.length ? l.length + ' result' + (l.length === 1 ? '' : 's') : 'Nothing found. The dark keeps its secrets.') : 'Type to search ' + catalog.list.length + ' meditations') + '</p>' +
    l.slice(0, 7).map((m) => '<div class="row" data-grid="1" data-z="1" style="margin-bottom:12px"><div class="f rr" data-a="play" data-id="' + esc(m.id) + '"><div class="rt2"><div class="ph"><b>' + pad3(m.n) + '</b></div><img src="' + esc(catalog.thumb(m)) + '" alt="" onerror="this.style.display=\'none\'"></div><span>' + esc(m.title) + '</span></div></div>').join('') +
    (l.length > 7 ? '<p class="ps">+' + (l.length - 7) + ' more — keep typing to narrow</p>' : '');
}
