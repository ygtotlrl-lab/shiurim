// app/books.js — מנוע הספרים: תנ״ך, החסידישע פרשה, משניות, שולחן ערוך הרב, עין יעקב, סידור ותהלים
// כל ספר — רשומה ב-BOOKS (app/data.js): קבוצות, ובכל קבוצה פריטים, ולכל פריט קטעי עמודים.
// קטע — [תיקייה, עמוד, הלבנות] לעמוד אחד, או [תיקייה, מעמוד, עד עמוד] לטווח שלם בלי הלבנה.
import { esc, openModal, toast } from '../core/ui.js';
import { hebDate, hebGematria, hebIsLeap, hebMonthNames, hebToGreg, hebYearLabelFull } from '../core/hebrew.js';
import { MSG_TH_ALL, MSG_TH_PEOPLE_TITLE, MSG_TH_PEOPLE_ADD, MSG_TH_PEOPLE_NAME, MSG_TH_PEOPLE_DATE, MSG_TH_DAY, MSG_TH_MONTH, MSG_TH_YEAR, MSG_TH_PEOPLE_NONE, MSG_TH_PEOPLE_DEL, MSG_TH_PEOPLE_SAVE, MSG_TH_PEOPLE_OPEN, MSG_PEREK, KEY_TH_PEOPLE, MSG_TH_FIX_NAME, MSG_TH_FIX_PH, MSG_TH_FIX_BAD, MSG_TH_KIND, MSG_TH_KIND_FIX, MSG_TH_KIND_BD, MSG_TH_PICK, MSG_SHM_NONE, MSG_MOREH, MSG_MOREH_OPEN, MSG_RCH, MSG_RCH_V1, MSG_RCH_VN, MSG_RCH_OF, MSG_RCH_NONE } from './constants.js';

import { tehillimAddThirty } from './calendar.js';
import { el, readBarHTML, sPick, sPickRawAny, sPickSet, sQ, scanSheet, ttSheets, topSecHTML } from './domain.js';
import { icon } from './icons.js';
import { BOOKS, BOOK_SCAN, SCAN, TH_CHAPTERS, TH_RCH, TH_VERSES } from './data.js';

// ── מרשם ──
function bookOf(screen) { var k = String(screen || '').replace(/^bk-/, ''); return BOOKS[k] || null; }
function bookKey(b) { return 'bk_' + b.k; }

// הפריטים בשורה אחת — המקום של כל פריט הוא הבחירה שנשמרת.
function bookItems(b) {
  if (b._items) return b._items;
  var out = [];
  b.groups.forEach(function (g) { g[1].forEach(function (it) { out.push({ g: g[0], lab: it[0], segs: it[1], fix: it[2] }); }); });
  b._items = out;
  return out;
}

function bookCur(b) { return sPick(bookKey(b), bookItems(b).length); }

function bookGroups(b) {
  var i = 0;
  return b.groups.map(function (g) {
    // 'daf' — הש״ס: הדף במקום המספר («ב»), והעמוד בשם («ע״א»), כמו מספר השיעור ושמו ברמב״ם.
    return { title: g[0], items: g[1].map(function (it, j) {
      if (b.num === 'daf') { var d = it[0].split(' '); return { i: i++, num: d[0], name: d.slice(1).join(' ') }; }
      return { i: i++, num: b.num === 'none' ? '' : hebGematria(j + 1, ''), name: b.split ? it[0].split(' · ')[1] : it[0] };
    }) };
  });
}

function bookLabel(b, i) {
  var it = bookItems(b)[i];
  return it ? (b.solo ? it.lab : it.g + ' · ' + it.lab) : '';
}

// ── העמודים ──
function bookRatio(dir, p) {
  var hs = BOOK_SCAN[dir] || SCAN[dir] || [];
  return hs[p - 1] ? 1600 / hs[p - 1] : 0.64;
}

// קטע — [תיקייה, עמוד, הלבנות%, חיתוך%?]: חיתוך משלו לקטע, במקום CROP של העמוד (רשות).
function segSheets(segs, shade) {
  var out = [];
  (segs || []).forEach(function (s) {
    if (typeof s[2] === 'number') {
      for (var p = s[1]; p <= s[2]; p++) out.push.apply(out, ttSheets(s[0], p, bookRatio(s[0], p), shade));
    } else out.push(scanSheet(s[0] + '/' + s[1] + '.png', bookRatio(s[0], s[1]), s[2], shade, s[3]));
  });
  return out;
}

// ── המסך ──
function bookScreenHTML(screen) {
  var b = bookOf(screen);
  if (b.people) return thPeopleScreenHTML(b);
  if (b.rch) return rchScreenHTML(b);
  var c = bookCur(b), n = bookItems(b).length;
  // פריט אחד (תהלים פרק כ׳) — בלי בורר ובלי «הקודם» ו«הבא»
  if (n === 1) return readBarHTML(screen, b.title, esc(bookLabel(b, c)), true) +
    '<div class="lesson read" id="now-body" data-id="' + c + '" data-act="read-toggle"></div>';
  return readBarHTML(screen, b.title, esc(bookLabel(b, c))) +
    (b.moreh ? topSecHTML('moreh', MSG_MOREH) : '') +
    '<div class="lesson read" id="now-body" data-id="' + c + '" data-act="read-toggle"></div>' +
    '<div class="read-end"><button class="btn ghost" data-act="bk-next" data-k="' + screen + '" data-id="' + ((c + n - 1) % n) + '">' + esc(b.prev) + '</button>' +
    '<button class="btn" data-act="bk-next" data-k="' + screen + '" data-id="' + ((c + 1) % n) + '">' + esc(b.next) + '</button></div>';
}

function bookMount(screen) {
  var b = bookOf(screen), now = sQ('#now-body');
  if (!now) return;
  if (b.people) { thPeopleMount(b, now); return; }
  if (b.rch) { rchMount(now); return; }
  var it = bookItems(b)[+now.dataset.id], pages = el('div', 'pages');
  // יום שאין לו עמודים (ספר המצוות — עד שתיכנס סריקת הספר המלא) — הודעה במקום עמוד ריק
  if (!(it.segs || []).length) { now.appendChild(el('p', 'th-none', MSG_SHM_NONE)); return; }
  segSheets(it.segs, b.shade).forEach(function (f) { pages.appendChild(f); });
  // תהלים יומי — בכ״ט בחודש חסר אומרים גם את הפרקים של ל׳.
  if (b.k === 'thd' && +now.dataset.id === 28 && tehillimAddThirty()) {
    var t = bookItems(b)[29], hd = el('div', 'sect');
    hd.appendChild(el('h3', null, t.lab.split(' · ')[0]));
    pages.appendChild(hd);
    segSheets(t.segs, b.shade).forEach(function (f) { pages.appendChild(f); });
  }
  now.appendChild(pages);
  if (b.fixT && it.fix) bookFix(b, it.fix, pages);
}

// לוח התיקון והערות ותיקונים — כמו בתניא: כותרת ועמודים רק כשיש שורות למאמר, ובלעדיהן טוסט כשסוף המאמר נכנס למסך.
function bookFix(b, fix, pages) {
  var empty = [];
  b.fixT.forEach(function (t) {
    var segs = fix[t[1]] || [];
    if (!segs.length) { empty.push(t[2]); return; }
    var hd = el('div', 'sect');
    hd.appendChild(el('h3', null, t[0]));
    pages.appendChild(hd);
    segSheets(segs, false).forEach(function (f) { pages.appendChild(f); });
  });
  var end = sQ('.read-end');
  if (!empty.length || !end || !('IntersectionObserver' in window)) return;
  // חצי לפחות — כמו ב-fixSections: העמוד הסמוך ברצועה נוגע במסך בשבר פיקסל.
  var io = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting && e.intersectionRatio >= 0.5; })) return;
    io.disconnect();
    empty.forEach(function (m, i) { setTimeout(function () { toast(m, 5000); }, i * 1200); });
  }, { threshold: 0.5 });
  io.observe(end);
}

// ── תהלים — פרקים אישיים ──
// לכל אדם — שם ותאריך לידה עברי (יום · חודש · שנה). הפרק — מספר השנים שמלאו ועוד אחד, והוא מתחלף
// ביום ההולדת העברי, עם השקיעה שלפניו; סדר האנשים — כפי שנגרר בהגדרה.
// החודשים בשם ולא במספר — מספר החודש תלוי בשנה (אדר א׳ וב׳); אדר של שנה רגילה — אדר ב׳ בשנה מעוברת.
var TH_MONTHS = ['תשרי', 'חשון', 'כסלו', 'טבת', 'שבט', 'אדר', 'אדר א׳', 'אדר ב׳', 'ניסן', 'אייר', 'סיון', 'תמוז', 'מנחם אב', 'אלול'];

function thMonthIndex(name, hy) {
  var names = hebMonthNames(hy);
  if (hebIsLeap(hy)) { if (name === 'אדר') name = 'אדר ב׳'; }
  else if (name === 'אדר א׳' || name === 'אדר ב׳') name = 'אדר';
  return names.indexOf(name);
}

// רשומה ישנה — יום לידה לועזי ו«אחרי השקיעה» — מומרת לתאריך העברי שלה.
function thFromGreg(p) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.d || '');
  if (!m) return null;
  var d = new Date(+m[1], +m[2] - 1, +m[3], 12);
  if (p.night) d.setDate(d.getDate() + 1);
  var h = hebDate(d);
  return h.ok ? { n: p.n || '', hy: h.year, hm: h.monthName, hd: h.day } : null;
}

// שני סוגים: פרק קבוע ({t:'fix', n, ch}) ויום הולדת ({n, hy, hm, hd}) — רשומה ישנה בלי t היא יום הולדת.
function thPeople() {
  var v = sPickRawAny(KEY_TH_PEOPLE);
  if (!Array.isArray(v)) return [];
  return v.map(function (p) {
    if (p && p.t === 'fix') return p.ch >= 1 && p.ch <= 150 ? p : null;
    return p && p.hy ? p : (p && p.d ? thFromGreg(p) : null);
  }).filter(function (p) { return p && (p.t === 'fix' || (p.hy && p.hm && p.hd)); });
}

// הפרק של רשומה — הקבוע כמות שהוא, ויום ההולדת — לפי השנים שמלאו
function thCh(p) { return p.t === 'fix' ? p.ch : thChapterOf(p); }
// הרשומות שיש להן פרק היום, בסדר שנקבע בעריכה
function thEntries() {
  return thPeople().map(function (p) { return { p: p, ch: thCh(p) }; }).filter(function (e) { return e.ch; });
}
function thEntryLabel(e) { return (e.p.n ? e.p.n + ' — ' : '') + MSG_PEREK + hebGematria(e.ch, ''); }
function thCur() { return sPick(bookKey(BOOKS.thp), Math.max(1, thEntries().length)); }

// מספר הפרק באותיות («כג», «קיט») — סכום הגימטריה; ספרות מתקבלות גם הן
var TH_GEM = { 'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400 };
function thParseCh(str) {
  var t = String(str || '').replace(/[\s'"׳״]/g, '');
  if (!t) return 0;
  if (/^\d+$/.test(t)) return +t;
  var n = 0;
  for (var i = 0; i < t.length; i++) { if (!TH_GEM[t[i]]) return 0; n += TH_GEM[t[i]]; }
  return n;
}

// השקיעה בירושלים (NOAA, מקורב לדקות) — היום העברי מתחלף בה.
function thSunset(d) {
  var lat = 31.78 * Math.PI / 180, lon = 35.22;
  var start = Date.UTC(d.getFullYear(), 0, 0), doy = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 864e5);
  var g = 2 * Math.PI / 365 * (doy - 1 + 0.5);
  var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  var ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec)) * 180 / Math.PI;
  var utcMin = 720 - 4 * (lon - ha) - eq;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + utcMin * 6e4);
}

// היום העברי עכשיו — אחרי השקיעה כבר היום הבא.
function thHebNow(now) {
  now = now || new Date();
  var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  if (now >= thSunset(now)) d.setDate(d.getDate() + 1);
  return d;
}

function thChapterOf(p, now) {
  var day = thHebNow(now), t = hebDate(day);
  if (!t.ok) return null;
  var years = t.year - p.hy, mi = thMonthIndex(p.hm, t.year);
  var bd = mi >= 0 ? hebToGreg(t.year, mi, p.hd) : null;
  if (bd && day < bd) years--;
  var ch = years + 1;
  return ch >= 1 && ch <= 150 ? ch : null;
}

// המסך — כל הפרקים ברצף, פרק אחרי פרק, וכותרת לכל אחד (עמוד משלה) — בלי «לפרק הקודם» ו«לפרק הבא»;
// הבורר העליון קופץ לפרק שנבחר; «עריכה» — בתחתית הבורר.
function thPeopleScreenHTML(b) {
  return readBarHTML('bk-' + b.k, b.title, esc(thEntries().length > 1 ? MSG_TH_ALL : b.label)) +
    '<div class="lesson read" id="now-body" data-id="' + thCur() + '" data-act="read-toggle"></div>';
}

function thPeopleMount(b, now) {
  var es = thEntries(), pages = el('div', 'pages'), to = null;
  if (!es.length) { now.appendChild(el('p', 'th-none', MSG_TH_PEOPLE_NONE)); return; }
  es.forEach(function (e, i) {
    var hd = el('div', 'sect');
    hd.appendChild(el('h3', null, thEntryLabel(e)));
    pages.appendChild(hd);
    if (i === +now.dataset.id) to = hd;
    segSheets(TH_CHAPTERS[e.ch - 1], false).forEach(function (f) { pages.appendChild(f); });
  });
  now.appendChild(pages);
  if (to && to !== pages.firstChild) requestAnimationFrame(function () { to.scrollIntoView({ block: 'nearest', inline: 'start' }); });
}

// ── תהלים — ראש חודש ──
// מנהג עתיק (אגרות קודש אדמו״ר מוהריי״צ ח״ה, א׳שלט — י״ח טבת תש״א): בכל ראש חודש — פסוק אחד עם פרש״י מהפרק שמספרו כמספר
// שנות חייו; פרק שפסוקיו רבים — שנים או יותר, ופרק שפסוקיו מעטים — כופלים שיעלה כמספר חדשי השנה.
// השנה — מיום ההולדת העברי ועד הבא, וראשי החודשים שבה ממוספרים מהראשון שאחריו (ראש חודש שחל ביום ההולדת — הראשון);
// פרק קצר — חוזרים עליו כולו לפי הסדר, ופרק ארוך — הפסוקים מתחלקים שווה בשווה על ראשי החודשים, והעודף בראשונים.
// כך גם בפסוקים שפורסמו לפרק של הרבי: ר״ח טבת תשפ״ה — קכג (ארבעה פסוקים), החודש התשיעי — פסוק א׳; ר״ח שבט תשפ״ו — קכד, העשירי — ב׳.
// העמודים — הפרק כולו ממקראות גדולות (תנ״ך), עם רש״י; ומי שבפרקים האישיים בפרק קבוע — אינו כאן: אין לו יום הולדת למנות ממנו.
function rchDay(now) {
  var d = thHebNow(now), t = hebDate(d);
  if (!t.ok) return null;
  // ל׳ בחודש — כבר ראש חודש של הבא
  var r = t.day === 30 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12) : hebToGreg(t.year, t.monthIndex, 1);
  var h = r && hebDate(r);
  return h && h.ok ? { r: r, hy: h.year, name: h.monthName } : null;
}
function rchBirthday(p, hy) { var mi = thMonthIndex(p.hm, hy); return mi >= 0 ? hebToGreg(hy, mi, p.hd) : null; }
function rchOf(p, day) {
  var b0 = rchBirthday(p, day.hy);
  if (!b0) return null;
  var y0 = b0 > day.r ? day.hy - 1 : day.hy, from = rchBirthday(p, y0), to = rchBirthday(p, y0 + 1), ch = thChapterOf(p, day.r);
  if (!from || !to || !ch) return null;
  var k = 0, m = 0;
  [y0, y0 + 1].forEach(function (hy) {
    hebMonthNames(hy).forEach(function (n, mi) {
      var g = hebToGreg(hy, mi, 1);
      if (!g || g < from || g >= to) return;
      m++;
      if (g <= day.r) k = m;
    });
  });
  var v = TH_VERSES[ch - 1], first, n;
  if (v <= m) { first = (k - 1) % v + 1; n = 1; }
  else { var base = Math.floor(v / m), extra = v % m; first = (k - 1) * base + Math.min(k - 1, extra) + 1; n = base + (k <= extra ? 1 : 0); }
  return { p: p, ch: ch, k: k, m: m, first: first, n: n };
}
// העמודים של הפרק — בעמוד שמופה (TH_RCH) כל מה שאינו מהפסוקים של החודש מוצלל, ועמוד שאין בו מהם — יורד;
// עמוד שלא מופה — שלם. ההצללה — המשלים של המלבנים: רצועות לפי קצות המלבנים, ובכל רצועה — הפערים שביניהם.
function rchShade(keeps) {
  var ys = [0, 100];
  keeps.forEach(function (k) { ys.push(k[0], k[1]); });
  ys = ys.filter(function (y, i, a) { return a.indexOf(y) === i; }).sort(function (a, b) { return a - b; });
  var out = [];
  for (var i = 0; i + 1 < ys.length; i++) {
    var y0 = ys[i], y1 = ys[i + 1], x = 0;
    keeps.filter(function (k) { return k[0] <= y0 && k[1] >= y1; }).map(function (k) { return [k[2], k[2] + k[3]]; })
      .sort(function (a, b) { return a[0] - b[0]; })
      .forEach(function (iv) { if (iv[0] > x) out.push([y0, y1, x, iv[0] - x]); x = Math.max(x, iv[1]); });
    if (x < 100) out.push([y0, y1, x, 100 - x]);
  }
  // רצועות סמוכות באותו רוחב — מלבן אחד
  return out.reduce(function (acc, r) {
    var p = acc.filter(function (q) { return q[1] === r[0] && q[2] === r[2] && q[3] === r[3]; })[0];
    if (p) p[1] = r[1]; else acc.push(r);
    return acc;
  }, []);
}
function rchSheets(e, segs) {
  var map = TH_RCH[e.ch];
  if (!map) return segSheets(segs, false);
  var keep = {}, out = [];
  map.v.slice(e.first - 1, e.first - 1 + e.n).forEach(function (rs) {
    rs.forEach(function (r) { var k = r[0] + '/' + r[1]; (keep[k] = keep[k] || []).push(r.slice(2)); });
  });
  segs.forEach(function (s) {
    for (var p = s[1]; p <= (typeof s[2] === 'number' ? s[2] : s[1]); p++) {
      var k = s[0] + '/' + p, mapped = map.pages.indexOf(k) >= 0;
      if (mapped && !keep[k]) continue;
      out.push(scanSheet(k + '.png', bookRatio(s[0], p), mapped ? rchShade(keep[k]) : null, true));
    }
  });
  return out;
}
function rchEntries() {
  var day = rchDay();
  if (!day) return { day: null, es: [] };
  return { day: day, es: thPeople().filter(function (p) { return p.t !== 'fix'; }).map(function (p) { return rchOf(p, day); }).filter(Boolean) };
}
function rchVerses(e) {
  return e.n === 1 ? MSG_RCH_V1 + hebGematria(e.first) : MSG_RCH_VN + hebGematria(e.first) + '–' + hebGematria(e.first + e.n - 1);
}
function rchCur() { return sPick(bookKey(BOOKS.thr), Math.max(1, rchEntries().es.length)); }
function rchScreenHTML(b) {
  var day = rchDay();
  return readBarHTML('bk-' + b.k, b.title, esc(day ? MSG_RCH + day.name : b.label)) +
    '<div class="lesson read" id="now-body" data-id="' + rchCur() + '" data-act="read-toggle"></div>';
}
function rchMount(now) {
  var x = rchEntries(), pages = el('div', 'pages'), to = null, tanach = BOOKS.tanach.groups.filter(function (g) { return g[0] === 'תהלים'; })[0][1];
  if (!x.es.length) { now.appendChild(el('p', 'th-none', MSG_RCH_NONE)); return; }
  x.es.forEach(function (e, i) {
    var hd = el('div', 'sect');
    hd.appendChild(el('h3', null, thEntryLabel(e)));
    hd.appendChild(el('p', 'rch-v', MSG_RCH + x.day.name + ' — ' + rchVerses(e)));
    hd.appendChild(el('span', null, MSG_RCH_OF.replace('{k}', e.k).replace('{m}', e.m)));
    pages.appendChild(hd);
    if (i === +now.dataset.id) to = hd;
    rchSheets(e, tanach[e.ch - 1][1]).forEach(function (f) { pages.appendChild(f); });
  });
  now.appendChild(pages);
  if (to && to !== pages.firstChild) requestAnimationFrame(function () { to.scrollIntoView({ block: 'nearest', inline: 'start' }); });
}

// הגדרת האנשים — גיליון: שורה לכל אדם עם ידית גרירה — שם, ותאריך לידה עברי בשלוש בחירות; שורה להוספה בתחתית.
function thOpts(vals, labs, cur) {
  return vals.map(function (v, i) { return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(labs[i]) + '</option>'; }).join('');
}

function thRowHTML(p, i) {
  var grip = '<div class="thp-row' + (p.t === 'fix' ? ' fix' : '') + '" data-i="' + i + '" data-t="' + (p.t === 'fix' ? 'fix' : 'bd') + '"><span class="thp-grip" aria-hidden="true">⋮⋮</span>';
  var del = '<button class="x-btn" data-act="th-people-del" data-id="' + i + '" aria-label="' + esc(MSG_TH_PEOPLE_DEL) + '">' + icon('close') + '</button></div>';
  if (p.t === 'fix') {
    return grip + '<input class="thp-n" data-f="n" value="' + esc(p.n || '') + '" placeholder="' + esc(MSG_TH_FIX_NAME) + '">' +
      '<div class="thp-d one"><label class="thp-ch"><span>' + esc(MSG_PEREK.trim()) + '</span><input data-f="ch" inputmode="text" value="' + esc(p.ch ? hebGematria(p.ch, '') : '') +
        '" placeholder="' + esc(MSG_TH_FIX_PH) + '" aria-label="' + esc(MSG_TH_FIX_PH) + '"></label></div>' + del;
  }
  var days = [], years = [], thisY = hebDate(new Date()).year || 5787;
  for (var d = 1; d <= 30; d++) days.push(d);
  for (var y = thisY; y >= 5640; y--) years.push(y);
  return grip +
    '<input class="thp-n" data-f="n" value="' + esc(p.n || '') + '" placeholder="' + esc(MSG_TH_PEOPLE_NAME) + '">' +
    '<div class="thp-d" role="group" aria-label="' + esc(MSG_TH_PEOPLE_DATE) + '">' +
    '<select data-f="hd">' + '<option value="">' + esc(MSG_TH_DAY) + '</option>' + thOpts(days, days.map(function (x) { return hebGematria(x); }), p.hd) + '</select>' +
    '<select data-f="hm">' + '<option value="">' + esc(MSG_TH_MONTH) + '</option>' + thOpts(TH_MONTHS, TH_MONTHS, p.hm) + '</select>' +
    '<select data-f="hy">' + '<option value="">' + esc(MSG_TH_YEAR) + '</option>' + thOpts(years, years.map(hebYearLabelFull), p.hy) + '</select></div>' + del;
}

// העריכה — שורה לכל פרק, ו«הוספת פרק» שפותחת את הבחירה: פרק קבוע או יום הולדת.
function thPeopleOpen() {
  var ps = thPeople();
  openModal(MSG_TH_PEOPLE_TITLE, '<div class="thp-wrap"><div class="thp-list" id="thp-list">' + ps.map(thRowHTML).join('') + '</div>' +
    '<button class="btn ghost" data-act="th-people-add">' + esc(MSG_TH_PEOPLE_ADD) + '</button>' +
    '<div class="thp-kind" id="thp-kind" hidden><b>' + esc(MSG_TH_KIND) + '</b>' +
      '<button class="btn ghost" data-act="th-people-kind" data-t="fix">' + icon('book') + esc(MSG_TH_KIND_FIX) + '</button>' +
      '<button class="btn ghost" data-act="th-people-kind" data-t="bd">' + icon('calendar') + esc(MSG_TH_KIND_BD) + '</button></div></div>',
    '<button class="btn ghost" data-act="modal-close">ביטול</button>' +
    '<button class="btn" data-act="th-people-save" data-ksave>' + icon('save') + esc(MSG_TH_PEOPLE_SAVE) + '</button>');
  thDragWire();
}

// null — יש שורה שאינה תקינה, ושום דבר אינו נשמר
function thPeopleRead() {
  var out = [], bad = false;
  document.querySelectorAll('#thp-list .thp-row').forEach(function (r) {
    var f = function (k) { var x = r.querySelector('[data-f=' + k + ']'); return x ? x.value : ''; };
    if (r.dataset.t === 'fix') {
      var raw = f('ch').trim(), ch = thParseCh(raw);
      if (!raw && !f('n').trim()) return;
      if (!(ch >= 1 && ch <= 150)) { bad = true; r.classList.add('bad'); return; }
      r.classList.remove('bad');
      out.push({ t: 'fix', n: f('n').trim(), ch: ch });
      return;
    }
    var p = { n: f('n').trim(), hy: +f('hy') || 0, hm: f('hm'), hd: +f('hd') || 0 };
    if (p.hy && p.hm && p.hd) out.push(p);
  });
  return bad ? null : out;
}

// «הוספת פרק» — פותחת את הבחירה; הבחירה מוסיפה שורה מהסוג שנבחר וסוגרת אותה
function thPeopleAdd() {
  var k = sQ('#thp-kind');
  if (k) { k.hidden = !k.hidden; if (!k.hidden) k.scrollIntoView({ block: 'nearest' }); }
}
function thPeopleKind(t) {
  var l = sQ('#thp-list'), k = sQ('#thp-kind');
  if (!l) return;
  if (k) k.hidden = true;
  l.insertAdjacentHTML('beforeend', thRowHTML(t === 'fix' ? { t: 'fix', n: '', ch: 0 } : { n: '', hy: '', hm: '', hd: '' }, l.children.length));
  l.lastElementChild.scrollIntoView({ block: 'nearest' });
  var inp = l.lastElementChild.querySelector(t === 'fix' ? '[data-f=ch]' : '[data-f=n]');
  if (inp) inp.focus();
  thDragWire();
}

function thPeopleDel(i) {
  var r = sQ('#thp-list .thp-row[data-i="' + i + '"]');
  if (r) r.remove();
}

function thPeopleSave() {
  var v = thPeopleRead();
  if (!v) { toast(MSG_TH_FIX_BAD, null, 'bad'); return false; }
  sPickSet(KEY_TH_PEOPLE, v);
  return true;
}

// גרירה מהידית — בעכבר ובמגע; הסדר נקרא מה-DOM בשמירה.
function thDragWire() {
  var l = sQ('#thp-list');
  if (!l || l.dataset.wired) return;
  l.dataset.wired = '1';
  var drag = null;
  // הגרירה ב-Pointer Events, מהידית בלבד; הסדר נגזר מה-DOM הסופי בשמירה.
  l.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.thp-grip')) return;
    drag = e.target.closest('.thp-row');
    if (!drag) return;
    drag.classList.add('drag');
    e.target.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  l.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var over = document.elementFromPoint(e.clientX, e.clientY);
    over = over && over.closest('.thp-row');
    if (!over || over === drag || over.parentNode !== l) return;
    var r = over.getBoundingClientRect();
    l.insertBefore(drag, e.clientY > r.top + r.height / 2 ? over.nextSibling : over);
  });
  function end() { if (drag) drag.classList.remove('drag'); drag = null; }
  l.addEventListener('pointerup', end);
  l.addEventListener('pointercancel', end);
}

// ── הבוררים ──
function bookPickers() {
  var out = {};
  Object.keys(BOOKS).forEach(function (k) {
    var b = BOOKS[k];
    if (b.people) {
      out['bk-' + k] = { key: bookKey(b), cur: thCur, title: MSG_TH_PICK,
        foot: function () { return '<button class="btn ghost" data-act="th-people-open">' + esc(MSG_TH_PEOPLE_OPEN) + '</button>'; },
        groups: function () {
        return [{ title: b.title, items: thEntries().map(function (e, i) {
          return { i: i, num: hebGematria(e.ch, ''), name: (e.p.n || (e.p.t === 'fix' ? MSG_TH_KIND_FIX : MSG_TH_KIND_BD)) };
        }) }];
      } };
      return;
    }
    if (b.rch) {
      out['bk-' + k] = { key: bookKey(b), cur: rchCur, title: MSG_TH_PICK,
        foot: function () { return '<button class="btn ghost" data-act="th-people-open">' + esc(MSG_TH_PEOPLE_OPEN) + '</button>'; },
        groups: function () {
        var x = rchEntries();
        return [{ title: b.title + (x.day ? ' ' + x.day.name : ''), items: x.es.map(function (e, i) {
          return { i: i, num: hebGematria(e.ch, ''), name: (e.p.n ? e.p.n + ' · ' : '') + rchVerses(e) };
        }) }];
      } };
      return;
    }
    out['bk-' + k] = { key: bookKey(b), cur: function () { return bookCur(b); }, groups: function () { return bookGroups(b); }, title: b.pick,
      foot: b.moreh ? function () { return '<button class="btn ghost" data-act="moreh-open" data-id="' + b.moreh + '">' + esc(MSG_MOREH_OPEN) + '</button>'; } : null };
  });
  return out;
}

export { bookCur, bookMount, bookOf, bookPickers, bookScreenHTML, thChapterOf, thCur, thPeopleAdd, thPeopleDel, thPeopleKind, thPeopleOpen, thPeopleSave };
