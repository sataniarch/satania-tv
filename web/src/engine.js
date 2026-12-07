class HtmlEngine {
  constructor(el, cb) {
    this.el = el; this.cb = cb; this.start = 0;
    const on = (n, f) => el.addEventListener(n, f);
    on('loadedmetadata', () => { if (this.start > 0 && isFinite(el.duration) && this.start < el.duration - 5) el.currentTime = this.start; this.start = 0; cb('meta'); });
    on('durationchange', () => cb('meta'));
    on('canplay', () => cb('ready'));
    on('playing', () => cb('playing'));
    on('waiting', () => cb('buffering'));
    on('pause', () => { if (!el.ended) cb('paused'); });
    on('ended', () => cb('ended'));
    on('error', () => { if (el.getAttribute('src')) cb('error'); });
  }
  load(src, o) {
    const el = this.el; this.start = o.start || 0;
    el.src = src; el.playbackRate = o.rate || 1; el.load();
    if (o.play) this.play();
  }
  play() { const p = this.el.play(); if (p && p.catch) p.catch(() => this.cb('paused')); }
  pause() { this.el.pause(); }
  seek(t) { this.el.currentTime = Math.max(0, t); }
  time() { return this.el.currentTime || 0; }
  duration() { return isFinite(this.el.duration) ? this.el.duration : 0; }
  setRate(r) { this.el.playbackRate = r; }
  volume() { return this.el.volume; }
  setVolume(v) { this.el.volume = Math.max(0, Math.min(1, v)); }
  ended() { return this.el.ended; }
  release() { this.el.removeAttribute('src'); this.el.load(); }
}

export const createEngine = (el, cb) => new HtmlEngine(el, cb);
