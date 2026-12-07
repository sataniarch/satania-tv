import { $, esc, ic, fmt } from './util.js';

export const st = $('#st');
export const ui = { SW: 1920, md: null };

export function fit() {
  let s = innerHeight / 1080, W = innerWidth / s, H = 1080;
  if (W < 1600) { s = innerWidth / 1600; W = 1600; H = innerHeight / s; }
  ui.SW = W;
  st.style.setProperty('--s', s); st.style.setProperty('--W', W + 'px'); st.style.setProperty('--H', H + 'px');
}

let tt;
export function toast(msg, ms) {
  const t = $('#ts'); t.textContent = msg;
  const pl = !$('#pl').hidden; t.style.bottom = pl ? 'auto' : '120px'; t.style.top = pl ? '130px' : 'auto';
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms || 2600);
}

export function modal(html, items, start) {
  const md = $('#md');
  ui.md = { items, i: start || 0 };
  md.hidden = false;
  md.innerHTML = '<div class="dg">' + html + '<div class="mnu">' + items.map((x) => '<div class="mi">' + x.l + '</div>').join('') + '</div></div>';
  md.offsetWidth; md.classList.add('on'); paintModal();
}
const paintModal = () => Array.prototype.forEach.call($('#md').querySelectorAll('.mi'), (e, k) => e.classList.toggle('foc', k === ui.md.i));
export function closeModal() {
  const md = $('#md'); md.classList.remove('on'); ui.md = null;
  setTimeout(() => { if (!ui.md) md.hidden = true; }, 180);
}
export function modalKey(a) {
  const m = ui.md;
  if (a === 'up') m.i = Math.max(0, m.i - 1);
  else if (a === 'down') m.i = Math.min(m.items.length - 1, m.i + 1);
  else if (a === 'ok') { const f = m.items[m.i].fn; closeModal(); if (f) f(); return; }
  else if (a === 'back') { closeModal(); return; }
  paintModal();
}

export const RAIL = [['search', 'search', 'Search'], ['home', 'home', 'Home'], ['archive', 'archive', 'Archive'], ['playlists', 'list', 'Playlists'], ['library', 'library', 'Library'], ['settings', 'settings', 'Settings']];

export function drawRail(current, focusIdx, np, logo) {
  let h = '<img class="lg" src="' + logo + '" alt="">' + RAIL.map((x, k) =>
    '<div class="ri' + (current === x[0] ? ' cur' : '') + (focusIdx === k ? ' foc' : '') + '">' + ic(x[1]) + '<span>' + x[2] + '</span></div>').join('');
  if (np) h += '<div class="ri np' + (focusIdx === RAIL.length ? ' foc' : '') + '">' + ic(np.playing ? 'pause' : 'play') + '<span><b>Now playing</b><br>' + esc(np.item.title.slice(0, 26)) + '… ' + fmt(np.t) + '</span></div>';
  $('#rail').innerHTML = h;
}

export function hint(zone, screen, hasBack) {
  const t = zone === 'rail' ? '<b>▲▼</b> choose   <b>OK / ▶</b> open   <b>Back</b> exit'
    : screen === 'settings' ? '<b>OK</b> change   <b>◀</b> menu   <b>Back</b> menu'
    : screen === 'search' ? '<b>OK</b> type   <b>▶</b> results   <b>◀</b> menu'
    : screen === 'about' ? '<b>Back</b> return'
    : screen === 'remotetest' ? '<b>Back</b> leave'
    : '<b>OK</b> play   <b>Hold OK</b> more   <b>◀</b> menu   <b>Back</b> ' + (hasBack ? 'previous' : 'menu');
  $('#hint').innerHTML = t;
}
