import { $, esc, ic, fmt, clamp, pad3 } from './util.js';
import { catalog } from './catalog.js';
import { store } from './store.js';
import { createEngine } from './engine.js';
import { toast, modal, st } from './ui.js';
import { AFT } from './state.js';

const BT = [['prev'], ['back'], ['play', 'big'], ['fwd'], ['next'], ['-'], ['sleep'], ['speed'], ['after'], ['src'], ['queue'], ['fav']];
const FADE_MS = 8000;
let P = null, E = null, hooks = {}, BE = [], hideT, seekT, hudT, lastSave = 0, spin = false, slLabel = '';
const native = (f, a) => { try { if (window.TVNative && window.TVNative[f]) window.TVNative[f](a); } catch (e) {} };

export function init(h) {
  hooks = h; E = createEngine($('#media'), onEngine);
  $('#btns').innerHTML = BT.map((b) => b[0] === '-' ? '<div class="sp"></div>' : '<div class="pb ' + (b[1] || '') + '" data-b="' + b[0] + '"></div>').join('') + '<div class="mn" id="mn" hidden></div>';
  BE = Array.prototype.slice.call($('#btns').querySelectorAll('.pb'));
  setInterval(tick, 250);
}

export const isOpen = () => !!P && !$('#pl').hidden;
export const has = () => !!P;
export const np = () => (P && P.min ? { item: P.item, playing: P.playing, t: P.t } : null);
export const persist = () => { if (P && P.id && P.t >= 1 && !E.ended()) store.savePosition(P.id, P.t, P.d); };
const setPlaying = (v) => { P.playing = v; catalog.playing = v; native('keepScreenOn', v && P.kind === 'video'); };

export function open(id, ids, o) {
  o = o || {}; const it = catalog.get(id); if (!it) return;
  if (P && P.id === id && P.min && !o.fromStart) { P.min = false; show(); return; }
  restoreVol();
  P = { id, ids: ids && ids.indexOf(id) >= 0 ? ids : [id], k: 0, item: it, kind: 'video', t: 0, d: 0, playing: false, ui: true, fz: 'btn', fi: 2, pend: null, acc: 0, ev: 0, ss: 0, last: 0,
    act: Date.now(), menu: null, q: false, qi: 0, min: false, speed: store.pref('speed') || 1, sleep: null, buffering: true, bufAt: Date.now(), err: false, fade: null };
  P.k = P.ids.indexOf(id);
  load(id, o.fromStart ? 0 : store.resumeAt(id), true, !o.fromStart);
  show();
}
export function onHide() {
  if (!P) return;
  if (P.playing && P.kind === 'video') { E.pause(); setPlaying(false); paintBtns(); }
  persist();
}
export const resume = () => { if (P) { P.min = false; show(); } };

function pick(it) {
  const a = store.pref('mode') === 'audio';
  if (a && it.audio) return { src: it.audio, kind: 'audio' };
  if (!a && it.video) return { src: it.video, kind: 'video' };
  return it.audio ? { src: it.audio, kind: 'audio' } : { src: it.video, kind: 'video' };
}

function load(id, start, autoplay, announce) {
  const it = catalog.get(id), s = pick(it);
  restoreVol(); P.id = id; P.item = it; P.kind = s.kind; P.t = start; P.d = store.duration(id); P.pend = null; P.err = false; P.buffering = true; P.bufAt = Date.now();
  store.pushHistory(id); store.unmarkNew(id);
  E.load(s.src, { start, play: autoplay, rate: P.speed, duration: P.d || 1800 });
  setPlaying(!!autoplay); paintP();
  if (announce && start > 0) toast('Resumed at ' + fmt(start));
}

function show() { st.classList.add('pl-open'); $('#pl').hidden = false; P.ui = true; P.fz = 'btn'; P.fi = 2; showUI(); paintP(); }

export function leave() {
  commit(); persist();
  const bg = P.kind === 'audio' && P.playing;
  if (!bg && P.playing) { E.pause(); setPlaying(false); }
  P.min = true; P.menu = null; P.q = false; $('#mn').hidden = true; $('#dr').classList.remove('on'); $('#pl').hidden = true; st.classList.remove('pl-open');
  toast(bg ? 'Still playing. Find it under “Now playing” in the menu' : 'Paused · saved at ' + fmt(P.t));
  if (hooks.onLeave) hooks.onLeave();
}

function onEngine(ev) {
  if (!P) return;
  if (ev === 'meta') { const d = E.duration(); if (d) { P.d = d; store.learnDuration(P.id, d); paintD(); } }
  else if (ev === 'playing') { P.buffering = false; hideSpin(); setPlaying(true); paintBtns(); }
  else if (ev === 'ready') { P.buffering = false; hideSpin(); }
  else if (ev === 'buffering') { if (!P.buffering) P.bufAt = Date.now(); P.buffering = true; }
  else if (ev === 'paused') { if (P.playing) setPlaying(false); paintBtns(); persist(); }
  else if (ev === 'ended') ended();
  else if (ev === 'error') fail();
}

function fail() {
  P.err = true; P.buffering = false; hideSpin(); setPlaying(false); paintBtns();
  const items = [{ l: 'Try again', fn: () => load(P.id, P.t, true, false) }];
  if (P.kind === 'video' && P.item.audio) items.push({ l: 'Play audio instead', fn: () => { store.setPref('mode', 'audio'); load(P.id, P.t, true, false); } });
  items.push({ l: 'Back', fn: () => leave() });
  modal('<h3>Playback problem</h3><p>This ' + P.kind + ' could not be loaded from the Internet Archive. Check the connection and try again.</p>', items);
}

function ended() {
  store.clearPosition(P.id);
  if (P.sleep && P.sleep.end) { P.sleep = null; setPlaying(false); toast('Sleep timer finished'); paintP(); return; }
  const a = store.pref('after');
  if (a === 'repeat') { E.seek(0); E.play(); P.t = 0; }
  else if (a === 'next' && P.k < P.ids.length - 1) step(1);
  else { setPlaying(false); P.t = P.d; showUI(); paintBtns(); }
}

function step(d) {
  const k = P.k + d; if (k < 0 || k >= P.ids.length) return;
  P.k = k; load(P.ids[k], store.resumeAt(P.ids[k]), true, false); if (d > 0) toast('Next: ' + P.item.title.slice(0, 48));
}

function seekStep(dir, fixed) {
  const n = Date.now(), gap = n - P.ev; P.ev = n;
  if (!fixed) { if (gap >= 300) P.ss = n; else if (n - P.last < 220) return; }
  P.last = n;
  const e = n - (P.ss || n), s = fixed ? 10 : e < 1200 ? 10 : e < 3000 ? 20 : e < 6000 ? 30 : 60;
  if (P.pend === null) P.acc = 0;
  P.acc += dir * s; P.pend = clamp((P.pend === null ? P.t : P.pend) + dir * s, 0, P.d || 1e9);
  hud((P.acc > 0 ? '+' : '−') + fmt(Math.abs(P.acc)) + '  →  ' + fmt(P.pend)); paintT();
  clearTimeout(seekT); seekT = setTimeout(commit, 550);
}
function commit() { clearTimeout(seekT); if (P && P.pend !== null) { E.seek(P.pend); P.t = P.pend; P.pend = null; P.buffering = true; P.bufAt = Date.now(); persist(); paintT(); } }

function togglePlay() {
  if (P.err) return load(P.id, P.t, true, false);
  commit();
  if (P.playing) { E.pause(); setPlaying(false); persist(); } else { E.play(); setPlaying(true); }
  paintBtns(); showUI(); hud(P.playing ? 'Play' : 'Paused');
}

function tick() {
  if (!P) return; const now = Date.now();
  if (P.pend === null && !P.err) { P.t = E.time(); const d = E.duration(); if (d && Math.abs(d - P.d) > 1) { P.d = d; store.learnDuration(P.id, d); paintD(); } }
  if (P.playing && now - lastSave > 5000) { persist(); lastSave = now; }
  const s = P.sleep;
  if (s && !s.end) {
    const left = s.at - now;
    if (left <= 0) { E.pause(); setPlaying(false); restoreVol(); P.sleep = null; toast('Sleep timer finished · playback stopped'); paintBtns(); persist(); }
    else if (left <= FADE_MS && P.playing) { if (P.fade === null) P.fade = E.volume(); E.setVolume(P.fade * left / FADE_MS); }
  }
  if (P.buffering && !spin && now - P.bufAt > 350 && !$('#pl').hidden) { spin = true; $('#spn').hidden = false; }
  const l = sleepLabel(); if (l !== slLabel) { slLabel = l; paintBtns(); }
  if (!$('#pl').hidden) { paintT(); $('#pl').classList.toggle('dim', P.kind === 'audio' && !P.ui && !P.menu && !P.q && now - P.act > 60000); }
}
const restoreVol = () => { if (P && P.fade !== null) { E.setVolume(P.fade); P.fade = null; } };
const hideSpin = () => { spin = false; $('#spn').hidden = true; };
const sleepLabel = () => (!P || !P.sleep ? '' : P.sleep.end ? 'At end' : Math.max(1, Math.ceil((P.sleep.at - Date.now()) / 60000)) + ' min');

function paintP() {
  const it = P.item, pl = $('#pl');
  pl.classList.toggle('is-au', P.kind === 'audio'); pl.classList.toggle('playing', P.playing);
  $('#pn').textContent = 'No. ' + pad3(it.n); $('#pt').textContent = it.title; $('#at').textContent = it.title;
  $('#cv').style.backgroundImage = 'url(' + catalog.thumb(it) + ')';
  paintD(); paintBtns(); paintT(); mediaSession();
}
const paintD = () => { $('#td').textContent = fmt(P.d); };
function paintT() { const t = P.pend === null ? P.t : P.pend; $('#tc').textContent = fmt(t); $('#bar').style.setProperty('--p', (P.d ? clamp(t / P.d, 0, 1) * 100 : 0) + '%'); }
function paintBtns() {
  const b = (id) => BE.filter((e) => e.getAttribute('data-b') === id)[0];
  b('play').innerHTML = ic(P.playing ? 'pause' : 'play');
  b('prev').innerHTML = ic('prev'); b('back').innerHTML = ic('back10'); b('fwd').innerHTML = ic('fwd10'); b('next').innerHTML = ic('next'); b('queue').innerHTML = ic('list');
  b('sleep').innerHTML = ic('moon') + sleepLabel(); b('sleep').classList.toggle('on', !!P.sleep);
  b('speed').textContent = P.speed + '×'; b('after').innerHTML = ic({ next: 'autonext', repeat: 'repeat', stop: 'stop' }[store.pref('after')]);
  b('src').innerHTML = ic(P.kind === 'audio' ? 'headphones' : 'pip') + (P.kind === 'audio' ? 'Audio' : 'Video');
  b('fav').classList.toggle('fv', store.isFav(P.id)); b('fav').innerHTML = ic('heart'); paintFocus();
}
function paintFocus() {
  const free = !P.menu && !P.q;
  BE.forEach((e, k) => e.classList.toggle('foc', P.ui && P.fz === 'btn' && k === P.fi && free));
  $('#bar').classList.toggle('foc', P.ui && P.fz === 'seek' && free);
}
function showUI() { P.ui = true; $('#pl').classList.add('ui-on'); paintFocus(); clearTimeout(hideT); if (P.playing) hideT = setTimeout(hideUI, 5000); }
function hideUI() { if (P.menu || P.q) return; P.ui = false; $('#pl').classList.remove('ui-on'); paintFocus(); }
function hud(t) { const h = $('#hud'); h.textContent = t; h.classList.add('on'); clearTimeout(hudT); hudT = setTimeout(() => h.classList.remove('on'), 900); }

function mediaSession() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: P.item.title, artist: 'Satania Archive', artwork: [{ src: catalog.thumb(P.item), sizes: '640x360', type: 'image/webp' }] });
    [['play', 'play'], ['pause', 'pause'], ['seekforward', 'ff'], ['seekbackward', 'rw'], ['nexttrack', 'next'], ['previoustrack', 'prev']].forEach((x) => { try { navigator.mediaSession.setActionHandler(x[0], () => media(x[1])); } catch (e) {} });
  } catch (e) {}
}

function items(id) {
  if (id === 'speed') return [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((v) => ({ l: v === 1 ? 'Normal' : v + '×', on: P.speed === v, fn: () => { P.speed = v; E.setRate(v); store.setPref('speed', v); } }));
  if (id === 'after') return Object.keys(AFT).map((k) => ({ l: AFT[k], on: store.pref('after') === k, fn: () => store.setPref('after', k) }));
  if (id === 'src') return [['Video', 'video'], ['Audio only', 'audio']].map((x) => ({ l: x[0], on: P.kind === x[1], fn: () => { store.setPref('mode', x[1]); commit(); load(P.id, P.t, P.playing, false); } }));
  return [['Off', 0], ['15 minutes', 15], ['30 minutes', 30], ['45 minutes', 45], ['1 hour', 60], ['90 minutes', 90], ['End of this meditation', -1]].map((x) => ({
    l: x[0], on: x[1] === 0 ? !P.sleep : !!P.sleep && (x[1] < 0 ? !!P.sleep.end : P.sleep.m === x[1]),
    fn: () => { restoreVol(); P.sleep = x[1] === 0 ? null : x[1] < 0 ? { end: 1 } : { m: x[1], at: Date.now() + x[1] * 60000 }; if (P.sleep) toast(x[1] < 0 ? 'Playback will stop when this meditation ends' : 'Sleep timer set for ' + x[0]); } }));
}
function openMenu(id) {
  const it = items(id); P.menu = { it, i: Math.max(0, it.map((x) => x.on).indexOf(true)) };
  const b = BE.filter((e) => e.getAttribute('data-b') === id)[0], mn = $('#mn');
  mn.hidden = false; mn.style.left = clamp(b.offsetLeft, 0, $('#btns').offsetWidth - 390) + 'px'; paintMenu(); showUI();
}
const closeMenu = () => { P.menu = null; $('#mn').hidden = true; paintFocus(); };
const paintMenu = () => { $('#mn').innerHTML = P.menu.it.map((x, k) => '<div class="mi' + (k === P.menu.i ? ' foc' : '') + '"><span>' + x.l + '</span><span>' + (x.on ? '✓' : '') + '</span></div>').join(''); paintFocus(); };
function openQ() { P.q = true; P.qi = P.k; $('#dr').classList.add('on'); paintQ(); paintFocus(); }
const closeQ = () => { P.q = false; $('#dr').classList.remove('on'); paintFocus(); };
function paintQ() {
  const a = clamp(P.qi - 4, 0, Math.max(0, P.ids.length - 9));
  $('#dr').innerHTML = '<h3>Up next · ' + P.ids.length + '</h3>' + P.ids.slice(a, a + 9).map((id, j) => { const m = catalog.get(id);
    return '<div class="mi' + (a + j === P.qi ? ' foc' : '') + (a + j === P.k ? ' cu' : '') + '"><b>' + pad3(m.n) + '</b><span>' + esc(m.title) + '</span></div>'; }).join('');
}

function button(id) {
  ({ prev: () => (P.t > 5 ? (E.seek(0), P.t = 0, paintT()) : step(-1)), back: () => seekStep(-1, true), play: togglePlay, fwd: () => seekStep(1, true), next: () => step(1), queue: openQ,
    fav: () => { toast(store.toggleFav(P.id) ? 'Added to favorites' : 'Removed from favorites'); paintBtns(); } }[id] || (() => openMenu(id)))();
}

export function media(a) {
  if (!P) return false;
  P.act = Date.now(); $('#pl').classList.remove('dim');
  if (a === 'playpause') { P.err ? load(P.id, P.t, true, false) : togglePlay(); } else if (a === 'play' && !P.playing) togglePlay(); else if (a === 'pause' && P.playing) togglePlay();
  else if (a === 'ff') seekStep(1, true); else if (a === 'rw') seekStep(-1, true);
  else if (a === 'next') step(1); else if (a === 'prev') (P.t > 5 ? (E.seek(0), P.t = 0) : step(-1));
  else if (a === 'stop') { E.pause(); setPlaying(false); persist(); if (!$('#pl').hidden) leave(); else paintBtns(); }
  else return false;
  return true;
}

export function key(a) {
  if (media(a)) return;
  P.act = Date.now(); $('#pl').classList.remove('dim');
  if (P.q) {
    if (a === 'up') P.qi = Math.max(0, P.qi - 1); else if (a === 'down') P.qi = Math.min(P.ids.length - 1, P.qi + 1);
    else if (a === 'ok') { P.k = P.qi; load(P.ids[P.k], store.resumeAt(P.ids[P.k]), true, false); closeQ(); return; } else if (a === 'back') { closeQ(); return; }
    paintQ(); return;
  }
  if (P.menu) {
    const m = P.menu;
    if (a === 'up') m.i = Math.max(0, m.i - 1); else if (a === 'down') m.i = Math.min(m.it.length - 1, m.i + 1);
    else if (a === 'ok') { m.it[m.i].fn(); closeMenu(); paintBtns(); showUI(); return; } else if (a === 'back') { closeMenu(); return; }
    paintMenu(); return;
  }
  if (a === 'back') { if (P.ui && P.playing) hideUI(); else leave(); return; }
  const d = a === 'left' ? -1 : a === 'right' ? 1 : 0;
  if (!P.ui) {
    if (d) seekStep(d); else if (a === 'up') { P.fz = 'seek'; showUI(); } else if (a === 'down') { P.fz = 'btn'; P.fi = 2; showUI(); }
    else if (a === 'ok' || a === 'menu') { P.fz = 'btn'; P.fi = 2; if (a === 'ok') togglePlay(); else showUI(); }
    return;
  }
  showUI();
  if (d) { if (P.fz === 'seek') seekStep(d); else P.fi = clamp(P.fi + d, 0, BE.length - 1); }
  else if (a === 'up') P.fz = 'seek'; else if (a === 'down') P.fz = 'btn';
  else if (a === 'ok') { if (P.fz === 'seek') commit(); else button(BE[P.fi].getAttribute('data-b')); }
  paintFocus();
}
