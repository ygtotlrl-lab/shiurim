// ── דפדוף כספר ──
// הקשה בשליש החיצוני של העמוד — הפינה מתקפלת אל הצד השני: בצד שמאל — לעמוד הבא (ספר מימין לשמאל), ובצד ימין — לקודם;
// וכך גם בגרירה לצד — הפינה הקרובה לאצבע (עליונה או תחתונה) מתקפלת אחרי האצבע; ורחש דפדוף קצר (app/sound.js).
// כשמבקשים להפחית תנועה — מעבר בלי קיפול.

import { KEY_LAST_PAGE } from './constants.js';
import { sPickRawAny, sPickSet } from './domain.js';
import { FLIP_FILE, soundPlay } from './sound.js';
import { dayToday } from '../core/util.js';

var _calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var _last = new WeakMap(), _raf = new WeakMap(), _busy = false;
var FLIP_SIDE = 0.3, FLIP_MS = 480, FLIP_STILL = 6, FLIP_EASE = 0.35;

function flipSound() { soundPlay(FLIP_FILE); }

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
  flipTo(box, cur, to, dir, (y - r.top) / r.height);
  return true;
}
// הקיפול — כמו באתרי דפדוף: פינת הדף נתפסת ומתקפלת אחרי האצבע לאורך קו קיפול אלכסוני; הצד שעוד לא התקפל — העתק של העמוד,
// הדש — גב הדף (נייר ומבעדו העמוד בשקיפות, הפוך), בהצללה של כיפוף, ומתחתיו העמוד החדש — כבר ברצועה — וצל הדש עליו.
// החשבון במסגרת שבה הקצה החופשי ב-x=0 והשדרה ב-x=W (לקודם — במראה): הפינה C, נקודת האצבע P, וקו הקיפול — האנך האמצעי ביניהם.
function _el(cls, parent) { var d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; }
function foldStart(box, cur, to, dir, yRel) {
  var page = box.children[cur], r = box.getBoundingClientRect();
  if (!page) return null;
  _busy = true;
  var ov = _el('read flip-ov', document.body);
  ov.style.left = r.left + 'px'; ov.style.top = r.top + 'px'; ov.style.width = r.width + 'px'; ov.style.height = r.height + 'px';
  var front = _el('pages', ov), copy = page.cloneNode(true); copy.style.transform = ''; front.appendChild(copy);
  var reveal = _el('flip-clip', ov), rsh = _el('flip-band', reveal);
  var back = _el('flip-back', ov), through = _el('pages flip-through', back), bsh = _el('flip-band', back);
  var copy2 = page.cloneNode(true); copy2.style.transform = ''; through.appendChild(copy2);
  back.style.width = r.width + 'px'; back.style.height = r.height + 'px';
  box.scrollLeft = -to * box.clientWidth;
  var W = r.width, H = r.height;
  var f = { box: box, cur: cur, to: to, dir: dir, ov: ov, front: front, reveal: reveal, rsh: rsh, back: back, bsh: bsh,
    W: W, H: H, C: { x: 0, y: yRel < 0.5 ? 0 : H }, t: 0 };
  f.P = { x: f.C.x, y: f.C.y };
  curlSet(f, f.P);
  return f;
}
function _real(f, p) { return f.dir > 0 ? p : { x: f.W - p.x, y: p.y }; }
function _poly(pts) { return pts.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + pts.map(function (p) { return p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px'; }).join(',') + ')'; }
// חיתוך מלבן העמוד בחצי-מישור: side(p) > 0 — צד הפינה
function _clip(f, side, keep) {
  var R = [{ x: 0, y: 0 }, { x: f.W, y: 0 }, { x: f.W, y: f.H }, { x: 0, y: f.H }], out = [];
  for (var i = 0; i < 4; i++) {
    var a = R[i], b = R[(i + 1) % 4], sa = side(a) * keep, sb = side(b) * keep;
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) { var k = sa / (sa - sb); out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); }
  }
  return out;
}
// רצועת הצללה: קו האפס על קו הקיפול, והצבעים לאורך הנורמל n (לכיוון הפינה)
function _band(el, M, n, D, stops) {
  el.style.left = (M.x - D) + 'px'; el.style.top = (M.y - D) + 'px'; el.style.width = el.style.height = 2 * D + 'px';
  el.style.transform = 'rotate(' + Math.atan2(n.y, n.x) + 'rad)';
  el.style.background = 'linear-gradient(to right,' + stops.map(function (s) { return s[1] + ' ' + (D + s[0]).toFixed(1) + 'px'; }).join(',') + ')';
}
function curlSet(f, P) {
  var W = f.W, H = f.H, C = f.C, S1 = { x: W, y: C.y }, S2 = { x: W, y: H - C.y }, diag = Math.hypot(W, H);
  // הדף מחובר לשדרה — הפינה אינה מתרחקת מקצות השדרה יותר מאורך הדף
  [[S1, W], [S2, diag]].forEach(function (c) {
    var dx = P.x - c[0].x, dy = P.y - c[0].y, d = Math.hypot(dx, dy);
    if (d > c[1]) { P = { x: c[0].x + dx * c[1] / d, y: c[0].y + dy * c[1] / d }; }
  });
  f.P = P; f.t = Math.max(0, Math.min(1, (P.x - C.x) / (2 * W)));
  var L = Math.hypot(C.x - P.x, C.y - P.y) / 2;
  if (L < 0.5) { f.front.style.clipPath = ''; f.reveal.style.clipPath = f.back.style.clipPath = _poly([]); return; }
  var nN = { x: (C.x - P.x) / (2 * L), y: (C.y - P.y) / (2 * L) }, MN = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 };
  var M = _real(f, MN), n = f.dir > 0 ? nN : { x: -nN.x, y: nN.y };
  var side = function (p) { return (p.x - M.x) * n.x + (p.y - M.y) * n.y; };
  var flap = _poly(_clip(f, side, 1));
  f.front.style.clipPath = _poly(_clip(f, side, -1));
  f.reveal.style.clipPath = flap; f.back.style.clipPath = flap;
  // גב הדף — שיקוף העמוד סביב קו הקיפול
  var u = { x: -n.y, y: n.x }, a = u.x * u.x - u.y * u.y, b = 2 * u.x * u.y, d = -a;
  f.back.style.transform = 'matrix(' + [a, b, b, d, M.x - (a * M.x + b * M.y), M.y - (b * M.x + d * M.y)].map(function (v) { return v.toFixed(4); }).join(',') + ')';
  var D = Math.hypot(W, H) * 2, k = Math.min(1, L / (W * 0.15)), w = Math.min(L, W * 0.35);
  _band(f.rsh, M, n, D, [[0, 'rgba(30,18,8,' + (0.4 * k).toFixed(3) + ')'], [w * 0.35, 'rgba(30,18,8,' + (0.12 * k).toFixed(3) + ')'], [w, 'rgba(30,18,8,0)']]);
  _band(f.bsh, M, n, D, [[0, 'rgba(30,18,8,.28)'], [L * 0.18, 'rgba(255,255,255,.18)'], [L * 0.55, 'rgba(30,18,8,0)'], [L, 'rgba(30,18,8,.12)']]);
}
// סיום — עד הסוף (done) או חזרה לעמוד שממנו התחלנו
function foldEnd(f, done) {
  var p0 = f.P, p1 = done ? { x: 2 * f.W, y: f.C.y } : { x: f.C.x, y: f.C.y };
  var ms = Math.max(140, FLIP_MS * (done ? 1 - f.t : f.t) * 1.4), lift = done ? f.H * 0.12 * (f.C.y ? 1 : -1) : 0, t0 = performance.now();
  if (done) flipSound();
  (function step(now) {
    var q = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - q, 3);
    curlSet(f, { x: p0.x + (p1.x - p0.x) * e, y: p0.y + (p1.y - p0.y) * e - lift * Math.sin(Math.PI * e) });
    if (q < 1) return requestAnimationFrame(step);
    if (!done) f.box.scrollLeft = -f.cur * f.box.clientWidth;
    f.ov.remove(); _busy = false;
  })(t0);
}
function flipTo(box, cur, to, dir, yRel) {
  if (_calm) { box.scrollLeft = -to * box.clientWidth; flipSound(); return; }
  var f = foldStart(box, cur, to, dir, yRel);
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
    var r = d.box.getBoundingClientRect();
    d.f = foldStart(d.box, cur, to, dir, (d.y0 - r.top) / r.height);
    if (!d.f) { d.dead = true; return; }
  }
  if (e.cancelable) e.preventDefault();
  // אצבע שעומדת במקום אינה עומדת לגמרי — רעד של פיקסלים, ובציר האופקי מוכפל פי 2.2. תזוזת אצבע קטנה מסף — אינה מזיזה את הדף,
  // והדף נע אל נקודת האצבע בהחלקה, פעם בפריים, ולא בכל אירוע מגע — כך הוא יציב כשהאצבע נחה, ורך כשהיא זזה.
  if (d.fx !== undefined && Math.hypot(t.clientX - d.fx, t.clientY - d.fy) < FLIP_STILL) return;
  d.fx = t.clientX; d.fy = t.clientY;
  d.tg = { x: d.f.C.x + Math.max(0, dx * d.f.dir) * 2.2, y: d.f.C.y + dy };
  if (!d.raf) d.raf = requestAnimationFrame(function step() {
    if (drag !== d || !d.f) { d.raf = 0; return; }
    var P = d.f.P, q = { x: P.x + (d.tg.x - P.x) * FLIP_EASE, y: P.y + (d.tg.y - P.y) * FLIP_EASE };
    if (Math.hypot(d.tg.x - q.x, d.tg.y - q.y) < 0.5) q = d.tg;
    var was = d.f.P;
    curlSet(d.f, q);
    d.raf = Math.hypot(d.f.P.x - was.x, d.f.P.y - was.y) > 0.2 ? requestAnimationFrame(step) : 0;
  });
}
function _touchEnd() {
  var d = drag; drag = null;
  if (!d || !d.f) return;
  if (d.raf) { cancelAnimationFrame(d.raf); d.raf = 0; }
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
// לכל בחירה (תפילה בסידור, פרק, שיעור) — העמוד שבו עזבנו אותה, ובחזרה אליה באותו יום — שם; ולמחרת — מתחילתה.
// לכל משתמש, בטבלת ההגדרות (`last_page@<מייל>`), ומסתנכרן בין המכשירים שלו — כמו הבחירה; ימים אחרים יורדים בכל שמירה.
// המפתח — המסך והבחירה (body.dataset.pgkey, מ-sRender).
function _pgAll() { var v = sPickRawAny(KEY_LAST_PAGE); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
function pageSave(idx) {
  var key = document.body.dataset.pgkey;
  if (!key) return;
  var all = _pgAll(), day = dayToday(), out = {};
  Object.keys(all).forEach(function (k) { if (all[k] && all[k].d === day) out[k] = all[k]; });
  out[key] = { i: idx, d: day };
  sPickSet(KEY_LAST_PAGE, out);
}
function pageRestore() {
  var key = document.body.dataset.pgkey, box = document.querySelector('#now-body > .pages');
  if (!key || !box) return;
  var s = _pgAll()[key];
  // בלי עמוד שמור — נקודת המוצא היא העמוד שבמסך, כדי שגם הדפדוף הראשון יישמר
  if (!s || s.d !== dayToday() || !(s.i > 0) || s.i >= box.children.length) { _last.set(box, _idx(box)); return; }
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
