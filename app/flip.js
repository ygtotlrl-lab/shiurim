// ── דפדוף כספר ──
// הקשה בשליש החיצוני של העמוד — הנייר מתקפל אל הצד השני: בצד שמאל — לעמוד הבא (ספר מימין לשמאל), ובצד ימין — לקודם.
// העתק של העמוד הנוכחי מונח מעל הרצועה, הרצועה עוברת מיד לעמוד הבא, וההעתק מתקפל סביב הקצה הנגדי ונעלם — ומתחתיו כבר העמוד החדש;
// ורחש דפדוף קצר, מרעש לבן מסונן (WebAudio, בלי קובץ). ההחלקה בגרירה — כמו שהייתה, בלי סיבוב. כשמבקשים להפחית תנועה — מעבר בלי קיפול.

import { lsGet, lsSet } from '../core/storage.js';
import { dayToday } from '../core/util.js';

var _calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var _ac = null, _last = new WeakMap(), _raf = new WeakMap(), _busy = false;
var FLIP_SIDE = 0.3, FLIP_MS = 480;

// באפליקציה המותקנת — הרחש מהמעטפת, כצליל מערכת (app-flip:), כדי שיישמע גם כש«נא לא להפריע» חוסם מדיה;
// בדפדפן — WebAudio.
function flipSound() {
  if (/\bwv\b/.test(navigator.userAgent)) {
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
function flipTo(box, cur, to, dir) {
  var W = box.clientWidth, r = box.getBoundingClientRect(), page = box.children[cur];
  if (_calm || !page || !Element.prototype.animate) { box.scrollLeft = -to * W; flipSound(); return; }
  _busy = true;
  // ההעתק — באותן מחלקות של הרצועה, כדי שהעמוד ייראה בו כמו במקומו
  var ov = document.createElement('div'); ov.className = 'read flip-ov';
  ov.style.left = r.left + 'px'; ov.style.top = r.top + 'px'; ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px';
  var strip = document.createElement('div'); strip.className = 'pages';
  var copy = page.cloneNode(true); copy.style.transform = ''; strip.appendChild(copy); ov.appendChild(strip);
  var sh = document.createElement('div'); sh.className = 'shade'; copy.appendChild(sh);
  document.body.appendChild(ov);
  var snap = box.style.scrollSnapType; box.style.scrollSnapType = 'none';
  box.scrollLeft = -to * W;
  box.style.scrollSnapType = snap;
  flipSound();
  // לבא — הקצה השמאלי מתרומם ומתקפל ימינה, סביב הקצה הימני; לקודם — במראה
  copy.style.transformOrigin = dir > 0 ? 'right center' : 'left center';
  copy.style.backfaceVisibility = 'hidden';
  var end = dir > 0 ? -100 : 100;
  copy.animate([{ transform: 'perspective(1800px) rotateY(0deg)' }, { transform: 'perspective(1800px) rotateY(' + end + 'deg)' }], { duration: FLIP_MS, easing: 'cubic-bezier(.45,.05,.7,.95)', fill: 'forwards' });
  sh.style.background = 'linear-gradient(' + (dir > 0 ? 'to left' : 'to right') + ',rgba(40,25,10,.25),rgba(40,25,10,0) 60%)';
  sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FLIP_MS, fill: 'forwards' });
  setTimeout(function () { ov.remove(); _busy = false; }, FLIP_MS + 20);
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

function flipInit() { document.addEventListener('scroll', _onScroll, { capture: true, passive: true }); }

export { flipInit, flipSound, flipTap, pageRestore };
