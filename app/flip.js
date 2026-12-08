// ── דפדוף כספר ──
// הקשה בשליש החיצוני של העמוד — הנייר מתקפל אל הצד השני: בצד שמאל — לעמוד הבא (ספר מימין לשמאל), ובצד ימין — לקודם.
// העתק של העמוד הנוכחי מונח מעל הרצועה, הרצועה עוברת מיד לעמוד הבא, וההעתק מתקפל סביב הקצה הנגדי ונעלם — ומתחתיו כבר העמוד החדש;
// וכך גם בגרירה לצד — הנייר מתקפל אחרי האצבע; ורחש דפדוף קצר. כשמבקשים להפחית תנועה — מעבר בלי קיפול.

import { lsGet, lsSet } from '../core/storage.js';
import { dayToday } from '../core/util.js';

var _calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var _ac = null, _last = new WeakMap(), _raf = new WeakMap(), _busy = false;
var FLIP_SIDE = 0.3, FLIP_MS = 480;

// באפליקציה המותקנת — הרחש מהמעטפת, כצליל מערכת (app-flip:), כדי שיישמע גם כש«נא לא להפריע» חוסם מדיה;
// בדפדפן, ובמעטפת ישנה שאינה מכירה את app-flip (בלי הסימן ShellFlip — שם הקישור היה נשלח לאנדרואיד: «אין אפליקציה שיכולה לפתוח») — WebAudio.
function flipSound() {
  if (/\bShellFlip\//.test(navigator.userAgent)) {
    var a = document.createElement('a'); a.href = 'app-flip:1'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume();
    var t = _ac.currentTime, dur = 0.32, n = Math.floor(_ac.sampleRate * dur);
    var buf = _ac.createBuffer(1, n, _ac.sampleRate), d = buf.getChannelData(0);
    // רחש נייר — רעש שמתחזק ונחלש, ובו כמה «פריכות» קטנות
    for (var i = 0; i < n; i++) {
      var x = i / n, env = Math.sin(Math.PI * Math.min(1, x * 1.4)) * (1 - x * 0.6);
      d[i] = (Math.random() * 2 - 1) * env * (Math.random() < 0.02 ? 1.8 : 1);
    }
    var src = _ac.createBufferSource(); src.buffer = buf;
    var bp = _ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(1800, t); bp.frequency.linearRampToValueAtTime(3800, t + dur);
    var g = _ac.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(_ac.destination);
    src.start(t); src.stop(t + dur);
  } catch (e) { console.warn('[flip] צליל', e); }
}

function _idx(box) { var W = box.clientWidth; return W ? Math.round(Math.abs(box.scrollLeft) / W) : 0; }
function _apply(box) {
  _raf.delete(box);
  var idx = _idx(box), prev = _last.get(box);
  if (prev !== undefined && prev !== idx) { if (!_busy) flipSound(); if (box.parentElement && box.parentElement.id === 'now-body') pageSave(idx); }
  _last.set(box, idx);
}

// הקשה בנקודה (x, y): בשוליים — דפדוף, ומחזירה true; במרכז או בעמוד מוגדל — false, וההקשה ממשיכה לאסוף את השורות.
function flipTap(x, y) {
  var el = document.elementFromPoint(x, y), box = el && el.closest && el.closest('.read .pages');
  if (!box || _busy || (el.closest('.pg') && el.closest('.pg').classList.contains('zoomed'))) return false;
  if (el.closest('button, a, input, select')) return false;
  var r = box.getBoundingClientRect(), rel = (x - r.left) / r.width;
  var dir = rel < FLIP_SIDE ? 1 : rel > 1 - FLIP_SIDE ? -1 : 0;
  if (!dir) return false;
  var cur = _idx(box), to = cur + dir;
  if (to < 0 || to >= box.children.length) return false;
  flipTo(box, cur, to, dir);
  return true;
}
// הקיפול — העתק של העמוד הנוכחי מעל הרצועה, והרצועה כבר בעמוד החדש מתחתיו. הקצה החופשי עולה אל הקורא, כמו בספר:
// לבא — סביב הקצה הימני, ולקודם — סביב השמאלי. fold(t) — 0 שטוח, 1 מקופל עד הסוף.
function foldStart(box, cur, to, dir) {
  var W = box.clientWidth, r = box.getBoundingClientRect(), page = box.children[cur];
  if (!page || !Element.prototype.animate) return null;
  _busy = true;
  var ov = document.createElement('div'); ov.className = 'read flip-ov';
  ov.style.left = r.left + 'px'; ov.style.top = r.top + 'px'; ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px';
  var strip = document.createElement('div'); strip.className = 'pages';
  var copy = page.cloneNode(true); copy.style.transform = ''; strip.appendChild(copy); ov.appendChild(strip);
  var sh = document.createElement('div'); sh.className = 'shade'; copy.appendChild(sh);
  sh.style.background = 'linear-gradient(' + (dir > 0 ? 'to left' : 'to right') + ',rgba(40,25,10,.25),rgba(40,25,10,0) 60%)';
  document.body.appendChild(ov);
  box.scrollLeft = -to * W;
  copy.style.transformOrigin = dir > 0 ? 'right center' : 'left center';
  copy.style.backfaceVisibility = 'hidden';
  var f = { box: box, cur: cur, to: to, dir: dir, ov: ov, copy: copy, sh: sh, t: 0 };
  foldSet(f, 0);
  return f;
}
function _deg(f, t) { return (f.dir > 0 ? 1 : -1) * 100 * t; }
function foldSet(f, t) {
  f.t = Math.max(0, Math.min(1, t));
  f.copy.style.transform = 'perspective(1800px) rotateY(' + _deg(f, f.t) + 'deg)';
  f.sh.style.opacity = String(f.t);
}
// סיום — עד הסוף (done) או חזרה לעמוד שממנו התחלנו
function foldEnd(f, done) {
  var t1 = done ? 1 : 0, ms = Math.max(120, FLIP_MS * Math.abs(t1 - f.t));
  if (done) flipSound();
  f.copy.animate([{ transform: f.copy.style.transform }, { transform: 'perspective(1800px) rotateY(' + _deg(f, t1) + 'deg)' }],
    { duration: ms, easing: 'cubic-bezier(.3,.1,.4,1)', fill: 'forwards' });
  f.sh.animate([{ opacity: f.t }, { opacity: t1 }], { duration: ms, fill: 'forwards' });
  setTimeout(function () {
    if (!done) f.box.scrollLeft = -f.cur * f.box.clientWidth;
    f.ov.remove(); _busy = false;
  }, ms + 20);
}
function flipTo(box, cur, to, dir) {
  if (_calm) { box.scrollLeft = -to * box.clientWidth; flipSound(); return; }
  var f = foldStart(box, cur, to, dir);
  if (!f) { box.scrollLeft = -to * box.clientWidth; flipSound(); return; }
  foldEnd(f, true);
}

// גרירה לצד — הנייר מתקפל אחרי האצבע (ולא הרצועה שגוללת): האצבע ימינה — לבא, שמאלה — לקודם;
// בעזיבה — מעבר אם עבר רבע מהקיפול או שהתנופה מהירה, ואחרת חזרה. עמוד מוגדל — הגרירה שלו כמו שהייתה (pzSwipe).
var drag = null;
function _touchStart(e) {
  drag = null;
  if (e.touches.length !== 1 || _busy) return;
  var t = e.touches[0], box = e.target.closest && e.target.closest('.read .pages');
  if (!box || (e.target.closest('.pg') && e.target.closest('.pg').classList.contains('zoomed'))) return;
  drag = { box: box, x0: t.clientX, y0: t.clientY, t0: Date.now(), f: null, dead: false };
}
function _touchMove(e) {
  var d = drag;
  if (!d || d.dead) return;
  if (e.touches.length !== 1) { if (d.f) { foldEnd(d.f, false); d.f = null; } d.dead = true; return; }
  var t = e.touches[0], dx = t.clientX - d.x0, dy = t.clientY - d.y0;
  if (!d.f) {
    // הרצועה אינה גוללת בגרירה — הנייר הוא שזז
    if (Math.abs(dx) >= Math.abs(dy) && e.cancelable) e.preventDefault();
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    if (Math.abs(dy) > Math.abs(dx)) { d.dead = true; return; }
    var dir = dx > 0 ? 1 : -1, cur = _idx(d.box), to = cur + dir;
    if (to < 0 || to >= d.box.children.length || _calm) { d.dead = true; return; }
    d.f = foldStart(d.box, cur, to, dir);
    if (!d.f) { d.dead = true; return; }
  }
  if (e.cancelable) e.preventDefault();
  foldSet(d.f, Math.max(0, dx * d.f.dir) / (d.box.clientWidth * 0.9));
}
function _touchEnd() {
  var d = drag; drag = null;
  if (!d || !d.f) return;
  var v = d.f.t / Math.max(1, Date.now() - d.t0) * 1000;
  foldEnd(d.f, d.f.t > 0.25 || v > 1.2);
}

function _onScroll(e) {
  var box = e.target;
  if (!box || !box.classList || !box.classList.contains('pages') || !box.closest('.read')) return;
  if (_raf.has(box)) return;
  _raf.set(box, requestAnimationFrame(function () { _apply(box); }));
}

// ── העמוד האחרון בשיעור ──
// לכל לימוד — העמוד שבו עזבנו את השיעור, ובחזרה אליו באותו יום — שם; ולמחרת, או בשיעור אחר — מתחילתו.
// המפתח — המסך והבחירה (body.dataset.pgkey, מ-sRender).
var PG_KEY = 'shiurim_last_page';
function _pgAll() { try { return JSON.parse(lsGet(PG_KEY) || '{}') || {}; } catch (e) { return {}; } }
function pageSave(idx) {
  var key = document.body.dataset.pgkey;
  if (!key) return;
  var all = _pgAll(), scr = key.split('|')[0];
  all[scr] = { k: key, i: idx, d: dayToday() };
  lsSet(PG_KEY, JSON.stringify(all));
}
function pageRestore() {
  var key = document.body.dataset.pgkey, box = document.querySelector('#now-body > .pages');
  if (!key || !box) return;
  var s = _pgAll()[key.split('|')[0]];
  if (!s || s.k !== key || s.d !== dayToday() || !(s.i > 0) || s.i >= box.children.length) return;
  _last.set(box, s.i);
  box.scrollLeft = -s.i * box.clientWidth;
}

function flipInit() {
  document.addEventListener('scroll', _onScroll, { capture: true, passive: true });
  document.addEventListener('touchstart', _touchStart, { passive: true });
  document.addEventListener('touchmove', _touchMove, { passive: false });
  document.addEventListener('touchend', _touchEnd, { passive: true });
  document.addEventListener('touchcancel', _touchEnd, { passive: true });
}

export { flipInit, flipSound, flipTap, pageRestore };
