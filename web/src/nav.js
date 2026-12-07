import { $, clamp } from './util.js';

export const nav = { G: [], pos: { r: 0, c: 0, w: 0 }, ct: null, main: null, mem: {}, key: '', onMove: null };

export function setRoot() { nav.ct = $('#ct'); nav.main = $('#main'); }

export function virtual(el, n, render) {
  el._v = { n, on: false,
    hydrate() { if (!this.on) { el.innerHTML = render(); this.on = true; } },
    drop() { if (this.on) { el.innerHTML = ''; this.on = false; } },
    cell(c) { this.hydrate(); return el.children[c]; } };
}

export function build() {
  nav.G = Array.prototype.slice.call(nav.ct.querySelectorAll('.row')).map((el) => {
    if (el._v) return { el, n: el._v.n, v: el._v, cell: (c) => el._v.cell(c) };
    const f = Array.prototype.slice.call(el.querySelectorAll('.f'));
    return { el, n: f.length, cell: (c) => f[c] };
  }).filter((r) => r.n);
  nav.pos = { r: 0, c: 0, w: 0 };
}

function windowRows(r) {
  nav.G.forEach((row, i) => { if (row.v) { if (Math.abs(i - r) <= 3) row.v.hydrate(); else if (Math.abs(i - r) > 9) row.v.drop(); } });
}

export function clearFocus() { const o = cur(); if (o) o.classList.remove('foc'); }
export const cur = () => { const row = nav.G[nav.pos.r]; return !row || (row.v && !row.v.on) ? null : row.cell(nav.pos.c); };
export const rowOf = (r) => nav.G[r];

export function focus(r, c, keepW) {
  if (!nav.G[r]) return;
  clearFocus();
  windowRows(r);
  const row = nav.G[r]; c = clamp(c, 0, row.n - 1);
  const el = row.cell(c); el.classList.add('foc');
  nav.pos = { r, c, w: keepW ? nav.pos.w : c };
  nav.mem[nav.key] = nav.pos;
  scrollTo(row, el);
  if (nav.onMove) nav.onMove(el);
}

function scrollTo(row, el) {
  const ct = nav.ct, vh = nav.main.clientHeight, rowEl = row.el, tr = rowEl.querySelector('.track');
  const box = rowEl.closest('.sec') || rowEl, pv = rowEl.previousElementSibling;
  let y;
  if (rowEl.getAttribute('data-grid') || ct.getAttribute('data-list')) {
    const top = pv && pv.classList.contains('row') ? pv.offsetTop : 0, bot = rowEl.offsetTop + rowEl.offsetHeight + 30;
    y = ct._y || 0; if (y > top) y = top; if (y < bot - vh) y = bot - vh;
    if (y > 16) { const f = nav.G[0].el.offsetTop; if (y < f) y = f; }
  } else y = box.offsetTop - 14;
  if (ct.getAttribute('data-fixed') || box.offsetTop + box.offsetHeight <= vh - 30) y = 0;
  y = clamp(y, 0, Math.max(0, ct.offsetHeight - vh + 20));
  ct._y = y; ct.style.transform = 'translateY(' + -y + 'px)';
  if (tr) {
    let sh = tr._s || 0; const l = el.offsetLeft, r = l + el.offsetWidth, vw = rowEl.clientWidth - 36;
    if (l < sh) sh = l; if (r > sh + vw) sh = r - vw;
    tr._s = sh; tr.style.transform = 'translateX(' + -sh + 'px)';
  }
}

export function move(dir) {
  const { r, c, w } = nav.pos, row = nav.G[r];
  if (dir === 'left') { if (c > 0) { focus(r, c - 1); return true; } return 'left'; }
  if (dir === 'right') { if (c < row.n - 1) { focus(r, c + 1); return true; } return 'right'; }
  const r2 = r + (dir === 'down' ? 1 : -1);
  if (!nav.G[r2]) return dir;
  focus(r2, Math.min(nav.G[r2].n - 1, w), true); return true;
}
