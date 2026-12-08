// ── הצלילים ──
// רחש הדפדוף, ופתיחת הספר וסגירתו במדף — הקלטות (Kenney, CC0) שב-app/, ורק כשהמתג «צלילים» שבהגדרות דולק (כבוי כברירת מחדל).
// באפליקציה המותקנת — המעטפת מנגנת את הקובץ כצליל מערכת (app-sound:<הקובץ>), כדי שיישמע גם כש«נא לא להפריע» חוסם מדיה,
// ושומרת אותו לפי שמו — צליל אחר הוא קובץ בשם חדש, בלי APK; בדפדפן — WebAudio, וכל קובץ נטען פעם אחת.

import { lsGet } from '../core/storage.js';

var SOUND_KEY = 's_flip_sound';
var FLIP_FILE = 'flip2.mp3', CLOSE_FILE = 'book-close.mp3';
var _ac = null, _buf = {}, _loading = {};

function soundPlay(file) {
  if (lsGet(SOUND_KEY, '') !== '1') return;
  if (/\bwv\b/.test(navigator.userAgent)) {
    var a = document.createElement('a'); a.href = 'app-sound:' + file; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!_ac) _ac = new AC();
    if (_ac.state === 'suspended') _ac.resume();
    if (_buf[file]) { var src = _ac.createBufferSource(); src.buffer = _buf[file]; src.connect(_ac.destination); src.start(); return; }
    if (_loading[file]) return;
    _loading[file] = true;
    fetch('./app/' + file).then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, no) { _ac.decodeAudioData(ab, ok, no); }); })
      .then(function (b) { _buf[file] = b; _loading[file] = false; soundPlay(file); })
      .catch(function (e) { _loading[file] = false; console.warn('[sound]', file, e); });
  } catch (e) { console.warn('[sound]', file, e); }
}

export { SOUND_KEY, FLIP_FILE, CLOSE_FILE, soundPlay };
