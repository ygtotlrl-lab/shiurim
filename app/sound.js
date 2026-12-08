// ── הצלילים ──
// רחש הדפדוף, ופתיחת הספר וסגירתו במדף — הקלטות (Kenney, CC0) שב-app/, ורק כשהמתג «צלילים» שבהגדרות דולק (כבוי כברירת מחדל).
// כל הצלילים מוכנים מהעלייה (soundsInit), כך שגם הראשון נשמע מיד, ובלי רשת — מהמטמון:
// באפליקציה המותקנת — הדף מצהיר למעטפת על כל הצלילים (app-sound:set=…), והיא שומרת וטוענת אותם ומנגנת כצליל מערכת
// (app-sound:<הקובץ>), כדי שיישמע גם כש«נא לא להפריע» חוסם מדיה — צליל אחר הוא קובץ בשם חדש, בלי APK;
// בדפדפן — WebAudio, והקבצים מפוענחים מראש.

import { lsGet } from '../core/storage.js';

var SOUND_KEY = 's_flip_sound';
var FLIP_FILE = 'flip2.mp3', CLOSE_FILE = 'book-close.mp3', SOUND_FILES = [FLIP_FILE, CLOSE_FILE];
var _ac = null, _buf = {}, _loading = {};

function _inApp() { return /\bwv\b/.test(navigator.userAgent); }
function _shell(part) {
  var a = document.createElement('a'); a.href = 'app-sound:' + part; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
}
function _ctx() {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!_ac && AC) _ac = new AC();
  return _ac;
}
// פענוח מראש בדפדפן; then — לניגון כשהטעינה הסתיימה.
function _load(file, then) {
  if (!_ctx() || _buf[file]) { if (then && _buf[file]) then(); return; }
  if (_loading[file]) { if (then) _loading[file].push(then); return; }
  _loading[file] = then ? [then] : [];
  fetch('./app/' + file).then(function (r) { return r.arrayBuffer(); })
    .then(function (ab) { return new Promise(function (ok, no) { _ac.decodeAudioData(ab, ok, no); }); })
    .then(function (b) { var q = _loading[file]; _buf[file] = b; _loading[file] = null; q.forEach(function (f) { f(); }); })
    .catch(function (e) { _loading[file] = null; console.warn('[sound]', file, e); });
}

// בעלייה, ובכל הדלקה של המתג: באפליקציה המותקנת — ההצהרה למעטפת (תמיד, כך שהצלילים מוכנים כשמדליקים);
// בדפדפן — הפענוח, רק כשהמתג דולק.
function soundsInit() {
  if (_inApp()) { _shell('set=' + SOUND_FILES.join(',')); return; }
  if (lsGet(SOUND_KEY, '') === '1') try { SOUND_FILES.forEach(function (f) { _load(f); }); } catch (e) { console.warn('[sound]', e); }
}

function soundPlay(file) {
  if (lsGet(SOUND_KEY, '') !== '1') return;
  if (_inApp()) { _shell(file); return; }
  try {
    if (!_ctx()) return;
    if (_ac.state === 'suspended') _ac.resume();
    _load(file, function () { var src = _ac.createBufferSource(); src.buffer = _buf[file]; src.connect(_ac.destination); src.start(); });
  } catch (e) { console.warn('[sound]', file, e); }
}

export { SOUND_KEY, FLIP_FILE, CLOSE_FILE, soundPlay, soundsInit };
