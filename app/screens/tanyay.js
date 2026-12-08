// app/screens/tanyay.js — תניא יומי: השיעור של היום לפי מורה השיעור, ואחריו לוח התיקון והערות ותיקונים
import { esc } from '../../core/ui.js';
import { MSG_LUACH, MSG_MOREH, MSG_NEXT_DAY, MSG_NOTES, MSG_NO_LUACH_DAY, MSG_NO_NOTES_DAY, MSG_PREV_DAY, MSG_SBT_TITLE, MSG_TANYA_DAY, MSG_YEAR_LEAP, MSG_YEAR_REG } from '../constants.js';
import { el, fixSections, readBarHTML, sbtRow, sQ, tanyaSheet, topSecHTML, tyCur, tyDay, tyLabel, tyMorehPages, tyStep } from '../domain.js';

function tanyayScreenHTML() {
  var c = tyCur();
  return readBarHTML('tanyay', MSG_TANYA_DAY, esc(tyLabel(c)) + '<span class="sep">·</span><span class="ps">' +
      esc(c >= 1000 ? MSG_YEAR_LEAP : MSG_YEAR_REG) + '</span>') +
    topSecHTML('moreh', MSG_MOREH) + topSecHTML('sbt', MSG_SBT_TITLE) +
    '<div class="lesson read" id="now-body" data-id="' + c + '" data-act="read-toggle"></div>' +
    '<div class="read-end"><button class="btn ghost" data-act="tanyay-next" data-id="' + tyStep(c, -1) + '">' + esc(MSG_PREV_DAY) + '</button>' +
    '<button class="btn" data-act="tanyay-next" data-id="' + tyStep(c, 1) + '">' + esc(MSG_NEXT_DAY) + '</button></div>';
}

// עמודי השיעור, ומה שלפניו ואחריו מולבן; ואחריהם — לוח התיקון והערות ותיקונים: שורות השיעור עצמו (x[4]), בכל החלקים —
// ולא כל שורות הפרק: שיעור שהוא חלק מפרק היה מציג תיקונים מהחלק שאינו בו. בלי שורות — טוסט. עמוד שמופיע פעמיים — בהלבנה המשותפת.
function tanyayFill(box) {
  var x = tyDay(+box.dataset.id), pages = el('div', 'pages'), own = x[4] || [[], []];
  x[2].forEach(function (pg) { pages.appendChild(tanyaSheet({ p: pg[0], w: pg[1] })); });
  var secs = [[MSG_LUACH, own[0], MSG_NO_LUACH_DAY], [MSG_NOTES, own[1], MSG_NO_NOTES_DAY]].map(function (sec) {
    return [sec[0], tyMerge(sec[1].map(function (it) { return { p: it[0], w: it[1], has: true }; })), sec[2]];
  });
  fixSections(pages, secs);
  box.appendChild(pages);
  // ובסוף — «פתיחת שיעורים בספר התניא»: עמודי הביאור של השיעור
  sbtRow(box, 'day', +box.dataset.id);
}

// עמוד שחוזר — פעם אחת: מולבן רק מה שמולבן בכולם (הלבנות לרוחב העמוד; הלבנה חלקית נשארת בעמוד נפרד).
function tyMerge(items) {
  var out = [];
  items.forEach(function (it) {
    var o = out.find(function (a) { return a.p === it.p && a.has && it.has; });
    var full = function (w) { return w.every(function (r) { return r.length === 2; }); };
    if (!o || !full(o.w) || !full(it.w)) { out.push({ p: it.p, w: it.w, has: it.has }); return; }
    var w = [];
    o.w.forEach(function (a) { it.w.forEach(function (b) { var s = Math.max(a[0], b[0]), e = Math.min(a[1], b[1]); if (e > s) w.push([s, e]); }); });
    o.w = w;
  });
  return out;
}

// מורה השיעור — מתחתית הבורר, בראש השיעור, כמו ברמב״ם; לפי המתג שבבורר, ולכן נבנה מחדש בכל פתיחה.
function tanyayMorehFill(box) {
  box.textContent = '';
  tyMorehPages().forEach(function (p) { box.appendChild(tanyaSheet({ p: p })); });
}

function tanyayMount() {
  var now = sQ('#now-body');
  if (now) tanyayFill(now);
}

export { tanyayMorehFill, tanyayMount, tanyayScreenHTML };
