// ── דפדוף כספר ──
// הרצועה נשארת רצועת גלילה (scroll-snap) — ההחלקה, ההגדלה והמעבר מקצה העמוד המוגדל כמות שהם; רק התצוגה משתנה:
// שני העמודים שבמעבר נשארים במקומם, והעמוד שנעזב מסתובב סביב השדרה שבצד ימין (ספר עברי) ונפתח אל העמוד שמתחתיו;
// ובכל מעבר לעמוד אחר — רחש דפדוף קצר, מרעש לבן מסונן (WebAudio, בלי קובץ). כשמבקשים להפחית תנועה — בלי סיבוב.

import { lsGet, lsSet } from '../core/storage.js';
import { dayToday } from '../core/util.js';

var _calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var _ac = null, _last = new WeakMap(), _raf = new WeakMap();

function flipSound() {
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

function _apply(box) {
  _raf.delete(box);
  var W = box.clientWidth;
  if (!W) return;
  var br = box.getBoundingClientRect();
  var kids = box.children, idx = 0, best = Infinity;
  for (var i = 0; i < kids.length; i++) {
    var k = kids[i], dx = k.getBoundingClientRect().left - br.left;
    if (Math.abs(dx) < best) { best = Math.abs(dx); idx = i; }
    if (_calm || Math.abs(dx) >= W || k.classList.contains('zoomed')) { k.style.transform = ''; k.style.zIndex = ''; k.classList.remove('turning'); continue; }
    if (dx > 0.5) {
      // העמוד שנעזב (או שחוזר) — במקומו, ומסתובב סביב השדרה שבימין
      var p = dx / W;
      k.style.transform = 'translateX(' + (-dx) + 'px) rotateY(' + (-p * 180) + 'deg)';
      k.style.zIndex = '2';
      k.style.setProperty('--fl', String(Math.sin(p * Math.PI)));
      k.classList.add('turning');
    } else if (dx < -0.5) {
      // העמוד הבא — במקומו, מתחת לעמוד המסתובב
      k.style.transform = 'translateX(' + (-dx) + 'px)';
      k.style.zIndex = '1';
      k.classList.remove('turning');
    } else { k.style.transform = ''; k.style.zIndex = ''; k.classList.remove('turning'); }
  }
  var prev = _last.get(box);
  if (prev !== undefined && prev !== idx) { flipSound(); if (box.parentElement && box.parentElement.id === 'now-body') pageSave(idx); }
  _last.set(box, idx);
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

export { flipInit, flipSound, pageRestore };
