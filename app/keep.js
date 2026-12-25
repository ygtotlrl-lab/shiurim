// app/keep.js — השיעורים של היום ומחר יורדים למכשיר מראש, ברקע: הלימוד עובד בלי רשת גם בשיעור שעוד לא נפתח
// השמירה עצמה — ב-service worker (KEEP שב-sw.js, core/sw.js): כל עמוד שנטען, מכל ספר, נשמר ואינו יורד שוב; כאן רק מבקשים מראש את מה שחסר.
import { hayomAdarTwin, partnerOf, tehillimAddThirty, todayChumash, todayHayom, todayRambam, todayRambam1, todayShnayim, todayTanyaDay, todayTanyaWeek, todayTehillimDay, weekParasha } from './calendar.js';
import { bookItems, segSheets, thEntries } from './books.js';
import { chSheets, el, haftaraOf, haftaraSheets, hyHeSheets, hyYiSheet, rambamInto, scansOf, shnayimSheets, tanyaChapter, tanyaSheet, tyDay } from './domain.js';
import { BOOKS, TH_CHAPTERS } from './data.js';
import { PARSHIOT } from './constants.js';

function book(k, i) { var it = BOOKS[k] && bookItems(BOOKS[k])[i]; if (it) segSheets(it.segs, false); }
function own(list) { (list || []).filter(function (x) { return x.has; }).forEach(tanyaSheet); }

// השיעורים שבבית — היומיים ופרשת השבוע — והפרקים האישיים בתהלים, לפי הלוח של היום הנתון
var DAY_LESSONS = [
  function () { book('sid', 0); },
  function (d) { var c = todayChumash(d), b = partnerOf(Math.floor(c / 7), d); chSheets(c); if (b !== null) chSheets(b * 7 + c % 7); },
  function (d) { book('thd', todayTehillimDay(d)); if (tehillimAddThirty(d)) book('thd', 29); },
  function () { thEntries().forEach(function (e) { segSheets(TH_CHAPTERS[e.ch - 1], false); }); },
  function (d) { var x = tyDay(todayTanyaDay(d)); x[2].concat.apply(x[2], x[4] || []).forEach(function (p) { tanyaSheet({ p: p[0] }); }); },
  function (d) { var i = todayHayom(d), j = hayomAdarTwin(i, d); [i].concat(j === null ? [] : [j]).forEach(function (k) { hyYiSheet(k); hyHeSheets(k); }); },
  function (d) { rambamInto(el('div'), todayRambam(d)); },
  function (d) { book('r1', todayRambam1(d)); },
  function (d) { book('shm', todayRambam(d)); },
  function (d) { var C = tanyaChapter(todayTanyaWeek(d)); C.pages.forEach(tanyaSheet); own(C.luach); own(C.notes); },
  function (d) {
    var n = PARSHIOT[weekParasha(d)[0]], i = 0;
    BOOKS.chassidus.groups.some(function (g) { if (g[0].replace(/^פרשת /, '') === n) return true; i += g[1].length; return false; });
    book('chassidus', i);
  },
  function (d) { var p = todayShnayim(d), b = partnerOf(p, d); [p].concat(b === null ? [] : [b]).forEach(function (x) { shnayimSheets(x); haftaraSheets(haftaraOf(x)); }); }
];
function dayScans(d) {
  var seen = {}, out = [];
  DAY_LESSONS.forEach(function (f, i) {
    try { scansOf(function () { f(d); }).forEach(function (u) { if (!seen[u]) { seen[u] = 1; out.push(u); } }); }
    catch (e) { console.warn('[keep] שיעור', i, e); }
  });
  return out;
}

// פעם ביום, ועמוד אחר עמוד — כך שעמוד שנפתח עכשיו אינו מחכה מאחורי ההורדה; נפילת רשת — ממשיכים בפתיחה הבאה.
// בלי עובד פעיל (ההתקנה הראשונה) אין מי שישמור, ובמצב חיסכון בנתונים — רק מה שנצפה.
var _day = '', _busy = false;
async function keepDays() {
  var now = new Date(), day = now.toDateString(), c = navigator.connection;
  if (_busy || _day === day || !navigator.onLine || !('caches' in window) || !navigator.serviceWorker || !navigator.serviceWorker.controller || (c && c.saveData)) return;
  _busy = true;
  try {
    var box = await caches.open('keep-' + self.APP.id), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
    var urls = dayScans(now).concat(dayScans(next));
    for (var i = 0; i < urls.length; i++) {
      if (await box.match(urls[i], { ignoreVary: true })) continue;
      var r = await fetch(urls[i]);
      if (!r.ok) { console.warn('[keep]', r.status, urls[i]); if (r.status === 504) return; continue; }
      await r.blob();
    }
    _day = day;
  } catch (e) { console.warn('[keep]', e); } finally { _busy = false; }
}
function keepStart() {
  setTimeout(keepDays, 6000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(keepDays, 6000); });
  window.addEventListener('online', function () { setTimeout(keepDays, 6000); });
}

export { dayScans, keepStart };
