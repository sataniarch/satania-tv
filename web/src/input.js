const BY_KEY = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok',
  Escape: 'back', Backspace: 'back', GoBack: 'back', BrowserBack: 'back', ContextMenu: 'menu', Tab: 'menu',
  MediaPlayPause: 'playpause', MediaPlay: 'play', MediaPause: 'pause', MediaStop: 'stop',
  MediaTrackNext: 'next', MediaTrackPrevious: 'prev', MediaFastForward: 'ff', MediaRewind: 'rw'
};
const BY_CODE = { 19: 'up', 20: 'down', 21: 'left', 22: 'right', 23: 'ok', 66: 'ok', 4: 'back', 82: 'menu', 85: 'playpause', 126: 'play', 127: 'pause', 86: 'stop', 87: 'next', 88: 'prev', 90: 'ff', 89: 'rw', 179: 'playpause', 178: 'stop', 176: 'next', 177: 'prev', 228: 'ff', 227: 'rw' };
const LONG_MS = 550;
const GAP_MS = 100;
const IME_END_MS = 700;
const STUCK_MS = 1500;

const isIme = (m) => !!m && m.fl !== undefined && (m.fl & 0x12) !== 0;
const isCanceled = (m) => !!m && m.fl !== undefined && (m.fl & 0x20) !== 0;

export function initInput(handler, opts) {
  opts = opts || {};
  const raw = opts.raw || function () {};
  const wantLong = () => !!(opts.wantLong && opts.wantLong());
  let st = 'idle';
  let longT = null, gapT = null, endT = null, fired = false, useLong = false, last = 0;

  const clearAll = () => { clearTimeout(longT); clearTimeout(gapT); clearTimeout(endT); };
  const finish = () => {
    clearAll();
    const tap = (st === 'gap' || st === 'down') && !fired;
    st = 'idle'; fired = false;
    if (tap) handler('ok', {});
  };
  const fireLong = (meta) => { clearTimeout(longT); fired = true; st = 'spent'; handler('okLong', meta); };

  const okDown = (meta) => {
    const now = Date.now();
    clearTimeout(gapT); clearTimeout(endT);
    if (st !== 'idle' && now - last > STUCK_MS) { clearAll(); st = 'idle'; }
    last = now;
    if (st === 'gap') { st = 'down'; return; }
    if (st !== 'idle') return;
    st = 'down'; fired = false; useLong = wantLong();
    if (useLong) longT = setTimeout(() => fireLong(meta), LONG_MS);
  };
  const okUp = (meta) => {
    last = Date.now();
    if (isCanceled(meta)) return;
    if (isIme(meta)) {
      if (st === 'idle') return;
      clearTimeout(endT); endT = setTimeout(finish, IME_END_MS);
      return;
    }
    if (st === 'idle') {
      if (!meta || meta.dt === undefined) return;
      handler(wantLong() && meta.dt >= LONG_MS ? 'okLong' : 'ok', meta);
      return;
    }
    clearTimeout(gapT); clearTimeout(endT);
    if (st === 'down' && useLong && !fired && meta && meta.dt >= LONG_MS) fireLong(meta);
    else if (st === 'down' && !useLong) { st = 'spent'; handler('ok', meta); }
    else if (st === 'down') st = 'gap';
    gapT = setTimeout(finish, GAP_MS);
  };
  const down = (a, meta) => { raw('D', a, meta); if (a !== 'ok') return handler(a, meta); okDown(meta); };
  const up = (a, meta) => { raw('U', a, meta); if (a === 'ok') okUp(meta); };

  const map = (e) => BY_KEY[e.key] || BY_CODE[e.keyCode] || null;
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const a = map(e);
    if (a) { e.preventDefault(); down(a, { repeat: e.repeat, key: e.key, src: 'dom' }); }
    else if (e.key.length === 1) { e.preventDefault(); handler('char', { c: e.key }); }
  });
  document.addEventListener('keyup', (e) => { const a = map(e); if (a) { e.preventDefault(); up(a, { key: e.key, src: 'dom' }); } });
  window.addEventListener('blur', () => { clearAll(); st = 'idle'; fired = false; });
  window.TVInput = { press: (a, m) => handler(a, m || {}), down: (a, m) => down(a, m || {}), up: (a, m) => up(a, m || {}) };
}
