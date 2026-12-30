// app/domain.js — הבחירה, הסנכרון, ותצוגת העמודים ששני המסכים משתמשים בה
import { errMsg, kvParse, netTimeout } from '../core/util.js';
import { _rowsPaged, ctxEpoch, ctxStale, idEq, mergeCore, pendClearMany, pendHas, pendMark, pushDirty,
         schedulePush } from '../core/sync.js';
import { MIRROR, mirrorSave } from '../core/mirror.js';
import { logAction } from '../core/log.js';
import { esc, openModal, pullRender, toast, uiNoDialog } from '../core/ui.js';
import { hebDayLabel, hebGematria } from '../core/hebrew.js';
import { ALIYOT, MSG_NAV_SHARE, CH_URL, KEY_CHUMASH, KEY_SHNAYIM, MSG_PICK_ALIYAH_TITLE, HY_MONTHS, HY_NAMES, HY_URL, KEY_HAYOM, KEY_RAMBAM, KEY_TANYA, MSG_PICK_DAY_TITLE, KV_TABLE, SHARED_KEYS, MSG_HAKDAMA, MSG_LOAD_FAIL, MSG_LOAD_OFF, MSG_MINHAG_OPEN, MSG_MOREH_CLOSE, MSG_MOREH_OPEN, MSG_PEREK, MSG_SPECIAL_OPEN, MSG_PICK_CUR, MSG_PICK_NONE, MSG_PICK_PARASHA_TITLE, MSG_PICK_SEARCH, MSG_PICK_TITLE, MSG_RAMBAM_OPENING, PARSHIOT, PUSH_TABLES, MT_URL, RAMBAM_VOLS, SCAN_W, TABLES, KEY_TANYA_DAY, MSG_YEAR_LEAP, MSG_YEAR_REG, TY_MONTHS, LESSONS, CHART_BOOKS, MSG_ALT_PAGE, MSG_BOOKS_TITLE, MSG_SHARE_FAIL, MSG_SHARE_NONE, MSG_SHARE_PREP, MSG_SHARE_TITLE, MSG_SOON, TANYA_BOOKS, TANYA_URL, ttDir, COVER_HINGE, COVER_TINT, TINT_APP, SBT_URL, MSG_SBT_OPEN } from './constants.js';
import { S, shell } from './state.js';
import { pageImg, pageUrl } from './pdf.js';

import { icon } from './icons.js';
import { shareFile } from '../core/share.js';
import { gauthUser } from '../core/gauth.js';
import { BOOK_URL, CH, CROP, HAFTAROT, HY, RAMBAM_LESSONS, RAMBAM_MAP, SBT_CH, SBT_DAY, SCAN, SCAN_SUB, TANYA_CHAPTERS, TANYA_FRAME, TANYA_RATIO, TY } from './data.js';

// ── מטא ──
function sTableMeta(t) {
  var i;
  for (i = 0; i < TABLES.length; i++) if (TABLES[i].t === t) return TABLES[i];
  return { t: t, key: 'client_id' };
}

// המפתח נגזר מהמטא — טבלת ההגדרות ממופתחת ב-key, ומפתח מוקלד היה מסמן שורה שהמיזוג אינו מוצא.
function sPendKey(t, r) { return sPendKeyOf(t, r && r[sTableMeta(t).key]); }

// ההגדרות מסומנות setting:<מפתח> בלי שם הטבלה — זה הסימון המשותף, ולא מה שנבדל.
function sPendKeyOf(t, k) { return (t === KV_TABLE ? 'setting' : t) + ':' + k; }

function sStripRows(t, rows) { return rows; }

function sLive(rows) { return (rows || []).filter(function (r) { return !r.deleted; }); }

// ── משיכה, מיזוג ודחיפה ──
// כשל מחזיר «אין ראיה» — מיזוג מול מערך ריק מוחק את מה שלא הספיק לעלות.
// בעמודים — בקשה אחת נחתכת בשקט בתקרת השורות, והמשיכה המלאה היא שמתירה להחיות שורה שלא עלתה (`full`).
function pullTable(t) {
  return _rowsPaged(function () { return S.sb.from(t).select('*'); }, sTableMeta(t).key, null).then(function (rows) {
    return rows ? { ok: true, rows: rows } : { ok: false, rows: [] };
  }, function () { return { ok: false, rows: [] }; });
}

function mergeTable(t, remote) {
  var m = sTableMeta(t);
  var merged = mergeCore(MIRROR[t] || [], remote, { key: m.key, isPending: function (k) {
    return pendHas(sPendKeyOf(t, k));
  }, pendKey: function (k) { return sPendKeyOf(t, k); }, full: true });
  MIRROR[t] = merged;
  mirrorSave(t);
  return merged;
}

function sSyncPull() {
  if (!S.sb) return Promise.resolve(false);
  if (S._syncBusy) return Promise.resolve(false);
  S._syncBusy = true;
  var ep = ctxEpoch();
  return Promise.all(PUSH_TABLES.map(pullTable)).then(function (res) {
    if (ctxStale(ep)) return false;
    var any = false, i;
    for (i = 0; i < PUSH_TABLES.length; i++) {
      if (!res[i].ok) continue;
      any = true;
      mergeTable(PUSH_TABLES[i], res[i].rows);
    }
    if (any && !S._sPullLogged) { S._sPullLogged = true; sSyncLog('pull', null, null); }
    return any;
  }).then(function (any) {
    S._syncBusy = false;
    if (any) pullRender(shell.sRender);
    return any;
  }, function (e) {
    S._syncBusy = false;
    console.error('[sync] משיכה נכשלה', e);
    return false;
  });
}

// אין לרשום כל מחזור סנכרון — הבדיקה המחזורית רצה כל שלוש שניות, ו-sh_sync_log היא insert בלבד.
// אין כניסה — user_name נרשם null, והמכשיר הוא שמזהה את הרישום.
function sSyncLog(action, key, recordCount, details) {
  try { logAction(action, key, recordCount, details); } catch (e) { }
}

function sSyncNow() {
  return sSyncPull().then(function () { return pushDirty(); })
    .then(function (r) { if (r && r.n) sSyncLog('push', null, r.n); return r; });
}

function pushSoon() { schedulePush(); }

var sQ = function (s) { return document.querySelector(s); };

// ── הכתיבה ──
function localPut(table, row) {
  var l = MIRROR[table], k = sTableMeta(table).key, i;
  for (i = 0; i < l.length; i++) if (idEq(l[i][k], row[k])) { l[i] = row; break; }
  if (i === l.length) l.push(row);
  mirrorSave(table);
  pendMark(sPendKey(table, row));
}

// ── הבחירה ──
// לכל משתמש בנפרד — גם רשימת האנשים בתהלים: המפתח נושא את המייל שלו (`<מפתח>@<מייל>`), ומסתנכרן בין המכשירים שלו.
function selKey(key) {
  var u = gauthUser();
  return !u || !u.login ? key : key + '@' + String(u.login).toLowerCase();
}
// המכשיר מחזיק רק את הבחירות של המשתמש המחובר (ואת המפתחות המשותפים) — כמו המדיניות שבמסד.
// שורה של משתמש אחר, מכניסה קודמת במכשיר, יורדת בעלייה עם הסימון שלה: המיזוג היה מסמן אותה לדחיפה, והמסד דוחה.
function sOwnOnly() {
  var tail = selKey(''), gone = [];
  if (!tail) return;
  var keep = (MIRROR[KV_TABLE] || []).filter(function (r) {
    var k = String(r.key);
    if (k.slice(-tail.length) === tail || SHARED_KEYS.indexOf(k) > -1) return true;
    gone.push(sPendKey(KV_TABLE, r));
    return false;
  });
  if (!gone.length) return;
  MIRROR[KV_TABLE] = keep;
  mirrorSave(KV_TABLE);
  pendClearMany(gone);
}
// מספר בטווח, או ברירת המחדל — ערך שאינו בטווח נקרא כבחירה שלא נעשתה.
function sPick(key, max) {
  key = selKey(key);
  var rows = sLive(MIRROR[KV_TABLE]), i, v;
  for (i = 0; i < rows.length; i++) {
    if (rows[i].key !== key) continue;
    v = kvParse(key, rows[i].value).value;
    return (typeof v === 'number' && v >= 0 && v < max) ? v : 0;
  }
  return 0;
}

// הערך השמור כמות שהוא, או null כשאין שורה — לתניא יומי, שבו 1000 ומעלה הוא שנה מעוברת.
function sPickRaw(key) {
  key = selKey(key);
  var rows = sLive(MIRROR[KV_TABLE]), i, v;
  for (i = 0; i < rows.length; i++) {
    if (rows[i].key !== key) continue;
    v = kvParse(key, rows[i].value).value;
    return typeof v === 'number' ? v : null;
  }
  return null;
}

// הערך השמור כמות שהוא (מערך, אובייקט) — לרשימת האנשים בתהלים; null כשאין שורה.
function sPickRawAny(key) {
  key = selKey(key);
  var rows = sLive(MIRROR[KV_TABLE]), i;
  for (i = 0; i < rows.length; i++) if (rows[i].key === key) return kvParse(key, rows[i].value).value;
  return null;
}

// מתג בהגדרות — 1 דולק; כבוי עד שמדליקים.
function swOn(key) { return sPickRaw(key) === 1; }

function sPickSet(key, v) {
  key = selKey(key);
  var rows = MIRROR[KV_TABLE], row = null, i;
  for (i = 0; i < rows.length; i++) if (rows[i].key === key) { row = rows[i]; break; }
  if (!row) row = { key: key, client_id: null, deleted: false, deleted_at: null, deleted_by: null };
  row.value = JSON.stringify(v);
  row.updated_at = Date.now();
  localPut(KV_TABLE, row);
  pushSoon();
}

// השיעור שנבחר בכל לימוד — הסדר הראשי והמסך של הלימוד קוראים אותו.
function rambamCur() { return sPick(KEY_RAMBAM, RAMBAM_LESSONS.length); }

function tanyaCur() { return sPick(KEY_TANYA, PARSHIOT.length); }

// ── תניא יומי ──
// הבחירה — מספר אחד: היום בשנה רגילה (0…), או 1000 ומעלה — בשנה מעוברת. המחזור מתחיל בי״ט כסלו,
// והחלוקה — לפי השנה שבה התחיל: שנה מעוברת אם בה אדר שני.
// בלי בחירה — א׳ תשרי בשנה רגילה; השיעור של היום נבחר בכניסה, מהלוח (calendar.js).
function tyCur() {
  var v = sPickRaw(KEY_TANYA_DAY);
  if (v === null) return 0;
  if (v >= 1000 && v - 1000 < TY.L.length) return v;
  return v >= 0 && v < TY.R.length ? v : 0;
}
function tyDay(v) { return v >= 1000 ? TY.L[v - 1000] : TY.R[v]; }
function tyLabel(v) { var x = tyDay(v); return hebDayLabel(tyNum(x[0])) + ' ' + TY_MONTHS[x[1]]; }
function tyNum(t) { var G = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30 }, n = 0; for (var k = 0; k < t.length; k++) n += G[t[k]] || 0; return n; }
// הקודם והבא — בתוך אותה חלוקה, ואחרי כ״ט אלול חוזרים לא׳ תשרי.
function tyStep(v, d) {
  var base = v >= 1000 ? 1000 : 0, n = base ? TY.L.length : TY.R.length;
  return base + ((v - base + d + n) % n);
}
// הבורר מציג חלוקה אחת — של היום הנבחר, או זו שהמתג שבראשו בחר.
var tyShow = null;
function tyShowSet(t) { tyShow = t; }
// מורה השיעור של התניא היומי — בסוף הדפוס (tny/328–335): השער, ולפי המתג שבבורר — שנה פשוטה (329–332) או מעוברת (332–335);
// עמוד 332 משותף — סוף הפשוטה וראש המעוברת.
function tyMorehPages() {
  var leap = tyShow ? tyShow === 'L' : tyCur() >= 1000;
  return [328].concat(leap ? [332, 333, 334, 335] : [329, 330, 331, 332]);
}
function tyGroups() {
  var cur = tyCur(), leap = tyShow ? tyShow === 'L' : cur >= 1000, L = leap ? TY.L : TY.R, base = leap ? 1000 : 0, out = [], last = null;
  L.forEach(function (x, i) {
    if (!last || last.m !== x[1]) { last = { m: x[1], title: TY_MONTHS[x[1]], items: [] }; out.push(last); }
    last.items.push({ i: base + i, num: hebDayLabel(tyNum(x[0])), name: TY_MONTHS[x[1]] });
  });
  return out;
}
function tyHead() {
  var leap = tyShow ? tyShow === 'L' : tyCur() >= 1000;
  return '<div class="ty-seg">' + [['R', MSG_YEAR_REG], ['L', MSG_YEAR_LEAP]].map(function (o) {
    var on = (o[0] === 'L') === leap;
    return '<button class="ty-opt' + (on ? ' on' : '') + '" data-act="ty-type" data-id="' + o[0] + '">' + esc(o[1]) + '</button>';
  }).join('') + '</div>';
}

// ── תוויות ──
function rambamLabel(i) { return RAMBAM_LESSONS[i][0]; }

function tanyaChapName(c) { return c === 0 ? MSG_HAKDAMA : MSG_PEREK + hebGematria(c, ''); }

function tanyaLabel(c) { return PARSHIOT[c] + ' — ' + tanyaChapName(c); }

// הספר של המסך — הרשומה שלו ב-LESSONS; ספר שנפתח מהתרשים בלבד — אין
function lessonHas(l, screen) {
  return l.screen === screen || (l.subs || []).some(function (s) { return s.screen === screen; });
}
function lessonOf(screen) { return LESSONS.filter(function (l) { return lessonHas(l, screen); })[0] || null; }
// הסגנון של כריכה — הצבע שלה (--cv) וקפל השדרה (--hg)
function coverCss(l) { var h = COVER_HINGE[l.k]; return '--cv:rgb(' + (COVER_TINT[l.k] || TINT_APP).join() + ');' + (h ? '--hg:' + h + '%;' : ''); }
function coverUrl(l, part) { return 'app/covers/' + l.k + '-' + part + '.webp'; }
// הצבע של השורות הצפות והגיליונות — צבע הכריכה של הספר הפתוח (COVER_TINT), ובלי ספר — החום של האפליקציה:
// --t לרקע ולכתב על לבן, ו---tl — אותו צבע בהיר, לכתב בערכה הכהה.
// tintOf — [הצבע, הבהיר], כל אחד כשלושה מספרים.
function tintOf(l) {
  var c = (l && COVER_TINT[l.k]) || TINT_APP;
  return [c.join(), c.map(function (v) { return Math.round(v + (255 - v) * 0.6); }).join()];
}
function tintSet(screen) {
  var c = tintOf(lessonOf(screen)), st = document.documentElement.style;
  st.setProperty('--t', 'rgb(' + c[0] + ')');
  st.setProperty('--tl', 'rgb(' + c[1] + ')');
}
function thumbHTML(l) { return l ? '<img class="th" src="' + coverUrl(l, 'small') + '" width="320" height="480" decoding="sync" alt="">' : ''; }
// כותרת הגיליון של ספר — הכריכה, שם הספר מעל, והכותרת.
function sheetBook(l, small) {
  var t = sQ('#modal-title');
  if (t) t.innerHTML = thumbHTML(l) + '<span class="sh-tw">' + (small ? '<small>' + esc(small) + '</small>' : '') + t.innerHTML + '</span>';
}

// סרגל הקריאה — צף מעל הדף, זכוכית: שם השיעור והבחירה, ופותח את הבורר; ומשני צדיו עיגול: השיתוף, ו«החלפת ספר»; הניווט — בשורה התחתונה.
// fixed — שיעור של פריט אחד (תהלים פרק כ׳): השם בלבד, בלי בורר.
function readBarHTML(kind, kicker, title, fixed) {
  var in_ = '<span class="rb-tw"><span class="rb-k">' + esc(kicker) + '</span><b>' + title + '</b></span>';
  return '<div class="readbar" id="readbar"><div class="in">' +
    '<button class="rb-books" data-act="lesson-share" aria-label="' + esc(MSG_NAV_SHARE) + '" title="' + esc(MSG_NAV_SHARE) + '">' + icon('share') + '</button>' +
    (fixed ? '<div class="rb-pick">' + in_ + '</div>'
      : '<button class="rb-pick" data-act="pick-open" data-k="' + kind + '">' + in_ + icon('down') + '</button>') +
    '<button class="rb-books" data-act="books-open" aria-label="' + esc(MSG_BOOKS_TITLE) + '" title="' + esc(MSG_BOOKS_TITLE) + '">' +
    icon('books') + '</button></div></div>';
}

// ── שיתוף השיעור ──
// עמודי השיעור שבמסך, כמו שהם מוצגים — הסריקה ועליה רצועות ההלבנה וההאפרה — מסמך PDF אחד, עמוד לכל דף (jpegsPdf ⟵ shareFile).
// עמוד שעוד לא נטען (טעינה עצלה) — נטען כאן; עמוד שלא הגיע — מדלגים עליו.
var SHARE_W = 1200;
function _pct(v, d) { var n = parseFloat(v); return isFinite(n) ? n / 100 : d; }
function _leafJpeg(leaf) {
  var img = leaf.querySelector('img');
  if (!img || !img.dataset.u) return Promise.resolve(null);
  return pageUrl(img.dataset.u).then(function (src) { return new Promise(function (res, rej) {
    var im = new Image();
    im.onload = function () {
      try { res(_leafDraw(leaf, im)); } catch (e) { rej(e); }
    };
    im.onerror = function () { res(null); };
    im.src = src;
  }); }, function () { return null; });
}
function _leafDraw(leaf, im) {
  {
    {
      var W = Math.min(SHARE_W, im.naturalWidth), H = Math.round(im.naturalHeight * W / im.naturalWidth);
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'), bg = getComputedStyle(leaf).backgroundColor || '#fff';
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.drawImage(im, 0, 0, W, H);
      leaf.querySelectorAll('.wh').forEach(function (w) {
        var st = w.style, t = _pct(st.getPropertyValue('--top'), 0) * H, h = _pct(st.getPropertyValue('--h'), 0) * H;
        var l = _pct(st.getPropertyValue('--left'), 0) * W, ww = _pct(st.getPropertyValue('--w'), 1) * W;
        g.fillStyle = w.classList.contains('shade') ? 'rgba(120,120,120,.38)' : bg;
        var clip = st.getPropertyValue('--clip');
        var pts = /polygon\(([^)]*)\)/.exec(clip || '');
        if (pts) {
          // רצועה משופעת — המצולע יחסי לרצועה עצמה
          g.beginPath();
          pts[1].split(',').forEach(function (p, i) {
            var xy = p.trim().split(/\s+/), x = l + _pct(xy[0], 0) * ww, y = t + _pct(xy[1], 0) * h;
            if (i) g.lineTo(x, y); else g.moveTo(x, y);
          });
          g.closePath(); g.fill();
        } else {
          g.fillRect(l - 1, t - 1, ww + 2, h + 2);
        }
      });
      // עמוד חתוך — כמו בתצוגה: רק החלק שבתוך גבולות הדיו.
      var cr = (leaf.dataset.crop || '').split(',').map(Number);
      if (cr.length === 4) {
        var x0 = Math.round(cr[0] / 100 * W), y0 = Math.round(cr[1] / 100 * H);
        var cw2 = Math.round(W - x0 - cr[2] / 100 * W), ch2 = Math.round(H - y0 - cr[3] / 100 * H);
        var c2 = document.createElement('canvas'); c2.width = cw2; c2.height = ch2;
        c2.getContext('2d').drawImage(c, x0, y0, cw2, ch2, 0, 0, cw2, ch2);
        c = c2;
      }
      return { b64: c.toDataURL('image/jpeg', 0.85).split(',')[1], w: c.width, h: c.height };
    }
  }
}
function lessonShare() {
  var leaves = Array.prototype.slice.call(document.querySelectorAll('#view .leaf'));
  if (!leaves.length) { toast(MSG_SHARE_NONE); return; }
  var bar = Array.prototype.map.call(document.querySelectorAll('#readbar .rb-k, #readbar .rb-tw b'), function (x) { return x.textContent; });
  var title = bar.join(' ').replace(/\s+/g, ' ').trim() || MSG_SHARE_TITLE;
  toast(MSG_SHARE_PREP);
  Promise.all(leaves.map(_leafJpeg)).then(function (out) {
    var pages = out.filter(Boolean);
    if (!pages.length) { toast(MSG_SHARE_NONE); return; }
    shareFile(jpegsPdf(pages), 'application/pdf', title + '.pdf');
  }).catch(function (e) { toast(MSG_SHARE_FAIL + errMsg(e), TOAST_MS, 'bad'); });
}

// מסמך PDF אחד מעמודי השיעור — עמוד לכל תמונה, ברוחב A4 ובגובה התמונה (JPEG כמות שהוא, DCTDecode), בלי ספרייה.
function jpegsPdf(pages) {
  var parts = [], len = 0, offs = [], kids = [];
  function add(str) { parts.push(str); len += str.length; }
  function obj(n, body) { offs[n] = len; add(n + ' 0 obj\n' + body + '\nendobj\n'); }
  add('%PDF-1.4\n');
  var n = pages.length;
  pages.forEach(function (pg, i) {
    var img = 3 + i * 3, cnt = img + 1, page = img + 2, W = 595, H = Math.round(595 * pg.h / pg.w);
    var bin = atob(pg.b64), draw = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
    obj(img, '<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bin.length + ' >>\nstream\n' + bin + '\nendstream');
    obj(cnt, '<< /Length ' + draw.length + ' >>\nstream\n' + draw + '\nendstream');
    obj(page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + img + ' 0 R >> >> /Contents ' + cnt + ' 0 R >>');
    kids.push(page + ' 0 R');
  });
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
  var total = 3 + n * 3, x = len, xref = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (var k = 1; k < total; k++) xref += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
  add(xref + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF');
  return btoa(parts.join(''));
}

// ── בחירת שיעור — גיליון מלמטה ──
// קבוצה לכל הלכות ברמב״ם ולכל חומש בתניא; שיעור שחוצה שתי הלכות נכנס לקבוצה של הראשונה.
function rambamGroups() {
  var out = [], last = null;
  RAMBAM_LESSONS.forEach(function (x, i) {
    var m = /^(הל' .+?) (פרק .+)$/.exec(x[0].split(' · ')[0]);
    var g = m ? m[1] : MSG_RAMBAM_OPENING;
    if (!last || last.title !== g) { last = { title: g, items: [] }; out.push(last); }
    last.items.push({ i: i, num: '', name: m ? x[0].slice(m[1].length + 1) : x[0] });
  });
  return out;
}

function tanyaGroups() {
  return TANYA_BOOKS.map(function (b, k) {
    var end = k + 1 < TANYA_BOOKS.length ? TANYA_BOOKS[k + 1][1] : PARSHIOT.length, items = [];
    for (var i = b[1]; i < end; i++) items.push({ i: i, num: PARSHIOT[i], name: tanyaChapName(i) });
    return { title: b[0], items: items };
  });
}

// לכל לימוד — מפתח הבחירה, הנוכחי, הקבוצות וכותרת הגיליון.
var PICKERS = {
  rambam: { key: KEY_RAMBAM, cur: rambamCur, groups: rambamGroups, title: MSG_PICK_TITLE },
  tanya: { key: KEY_TANYA, cur: tanyaCur, groups: tanyaGroups, title: MSG_PICK_PARASHA_TITLE },
  hayom: { key: KEY_HAYOM, cur: hayomCur, groups: hayomGroups, title: MSG_PICK_DAY_TITLE },
  chumash: { key: KEY_CHUMASH, cur: chumashCur, groups: chumashGroups, title: MSG_PICK_ALIYAH_TITLE },
  shnayim: { key: KEY_SHNAYIM, cur: shnayimCur, groups: shnayimGroups, title: MSG_PICK_PARASHA_TITLE },
  tanyay: { key: KEY_TANYA_DAY, cur: tyCur, groups: tyGroups, title: MSG_PICK_DAY_TITLE, head: tyHead }
};

function pickerOpen(kind) {
  var P = PICKERS[kind], isR = kind === 'rambam';
  if (!P) { uiNoDialog('pickerOpen', kind); return; }
  var cur = P.cur();
  var h = (P.head ? P.head() : '') + '<label class="pk-search">' + icon('search') + '<input type="search" data-inp="pick-q" aria-label="' +
          esc(MSG_PICK_SEARCH) + '" placeholder="' + esc(MSG_PICK_SEARCH) + '"></label><div class="pk-list" id="pk-list">';
  P.groups().forEach(function (g) {
    h += '<div class="pk-grp"><div class="pk-gt">' + esc(g.title) + '</div><div class="pk-box">' + g.items.map(function (it) {
      var on = it.i === cur;
      return '<button class="pk-it' + (on ? ' on' : '') + '" data-act="pick-go" data-k="' + kind + '" data-id="' + it.i +
             '" data-q="' + esc(pickNorm(g.title + ' ' + it.num + ' ' + it.name + ' ' + (it.i + 1))) + '">' +
             '<span class="pk-n">' + esc(it.num) + '</span><span class="pk-t">' + esc(it.name) +
             (on ? ' · ' + esc(MSG_PICK_CUR) : '') + '</span></button>';
    }).join('') + '</div></div>';
  });
  h += '<p class="pk-none hidden" id="pk-none">' + esc(MSG_PICK_NONE) + '</p></div>';
  var foot = P.foot ? P.foot() : isR ? '<button class="btn ghost" data-act="moreh-open">' + esc(MSG_MOREH_OPEN) + '</button>'
    : kind === 'tanyay' ? '<button class="btn ghost" data-act="moreh-open" data-id="ty">' + esc(MSG_MOREH_OPEN) + '</button>'
    : kind === 'shnayim' ? '<button class="btn ghost" data-act="minhag-open">' + esc(MSG_MINHAG_OPEN) + '</button>' +
      '<button class="btn ghost" data-act="special-open">' + esc(MSG_SPECIAL_OPEN) + '</button>' : '';
  openModal(P.title, h, foot);
  var l = lessonOf(kind);
  sheetBook(l, l ? l.lab : (sQ('#readbar .rb-k') || {}).textContent || '');
  var on = sQ('#pk-list .pk-it.on');
  if (on) on.scrollIntoView({ block: 'center' });
}

// החיפוש מסתיר במקום — כותרת שכל שיעוריה הוסתרו יורדת איתם.
// גרש וגרשיים אינם חלק מההשוואה — «יט» מוצא את «י״ט»; כל מילה בחיפוש נמצאת, בכל סדר.
function pickNorm(t) { return String(t || '').replace(/[״׳"']/g, ''); }

function pickerFilter(q) {
  var ws = pickNorm(q).trim().split(/\s+/).filter(Boolean);
  var any = false;
  document.querySelectorAll('#pk-list .pk-grp').forEach(function (g) {
    var shown = 0;
    g.querySelectorAll('.pk-it').forEach(function (b) {
      var hit = ws.every(function (w) { return b.dataset.q.indexOf(w) >= 0; });
      b.classList.toggle('hidden', !hit);
      if (hit) shown++;
    });
    g.classList.toggle('hidden', !shown);
    if (shown) any = true;
  });
  var none = sQ('#pk-none');
  if (none) none.classList.toggle('hidden', any);
}

// ── השיעורים ──
// שיעור פתוח כשיש לו מסך או אפליקציה, או כשאחד מחלקיו פתוח.
function lessonOpen(l) {
  return l.subs ? l.subs.some(lessonOpen) : !!(l.screen || l.app);
}

// קישור שהמעטפת פותחת כאפליקציה אחרת — ובדפדפן באנדרואיד, כרום פותח אותו בעצמו.
// במחשב אין אפליקציות אנדרואיד — הדף שלה בחנות
function lessonAppHref(l) { return !/Android/.test(navigator.userAgent) ? 'https://play.google.com/store/apps/details?id=' + l.app : 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=' + l.app + ';end'; }

// בחירה בין חלקי השיעור — גיליון מלמטה; חלק בלי תוכן מוצג באפור ואינו נלחץ.
function lessonPickOpen(k) {
  var l = LESSONS.concat(CHART_BOOKS).filter(function (x) { return x.k === k; })[0];
  if (!l || !l.subs) { uiNoDialog('lessonPickOpen', k); return; }
  openModal(l.lab, '<div class="lp-list"><div class="pk-box">' + l.subs.map(function (s) {
    if (!s.screen) {
      return '<div class="lp-it off" aria-disabled="true"><span class="lp-t">' + esc(s.lab) + '</span>' +
        '<span class="lp-soon">' + esc(MSG_SOON) + '</span></div>';
    }
    return '<button class="lp-it" data-act="lesson-go" data-id="' + esc(s.screen) + '"><span class="lp-t">' + esc(s.lab) +
      '</span><span class="lp-go">' + icon('down') + '</span></button>';
  }).join('') + '</div></div>', '');
  sheetBook(lessonOf(l.subs[0].screen), '');
}

// ── תוספת בראש השיעור ──
// מורה השיעור, מנהגי חב״ד בהפטרות וההפטרה המיוחדת — נפתחים מתחתית הבורר, בראש המסך, ונסגרים ב-✕.
function topSecHTML(id, title) {
  return '<section id="' + id + '" class="moreh read hidden" data-act="read-toggle"><div class="moreh-hd"><h2 id="' + id + '-t">' + esc(title) + '</h2>' +
    '<button class="x-btn" data-act="sec-close" data-id="' + id + '" aria-label="' + esc(MSG_MOREH_CLOSE) + '">' + icon('close') + '</button></div>' +
    '<div class="pages" id="' + id + '-pages"></div></section>';
}

// ── הסריקות ──
// כל הסריקות בתקן אחד — תמונה מוכנה לכל עמוד, ולא קובץ שהמכשיר מפענח.
// שם התיקייה — קוד הספר (ובספר רב־כרכים גם הכרך), והשלמה מדפוס אחר — הקוד ואות המקור (CLAUDE.md, «הסריקות»).
// tny* — מאגר התניא; hyy hyh — היום יום; tt* mnh hft — החומש, ספר המנהגים והפטרות דיהרנפורט; השאר — מאגר משנה תורה.
function fileUrl(path) {
  var d = path.split('/')[0];
  if (BOOK_URL[d]) return BOOK_URL[d] + path;
  if (/^sbt/.test(d)) return SBT_URL + path;
  return (/^tny/.test(d) ? TANYA_URL : /^hy[yh]$/.test(d) ? HY_URL : /^(tt\d|mnh$|hft$)/.test(d) ? CH_URL : MT_URL) + path;
}

// שיעור רמב״ם — העמודים מהספרים השלמים של רמב״ם לעם, וההלבנה של השיעור הסמוך מעליהם (RAMBAM_MAP).
function rambamInto(box, i) {
  (RAMBAM_MAP[i] || []).forEach(function (seg) {
    var dir = typeof seg[0] === 'string' ? seg[0] : RAMBAM_VOLS[seg[0]];
    if (Array.isArray(seg[2])) {
      var h = (SCAN[dir] || [])[seg[1] - 1];
      box.appendChild(scanSheet(dir + '/' + seg[1] + '.pdf', h ? SCAN_W / h : 0.64, seg[2]));
    } else scanInto(box, dir, seg[1], seg[2]);
  });
}

// היחס של כל עמוד בתיקייה — מהמרשם שההמרה כותבת.
function scanRatios(dir) {
  return (SCAN[dir] || []).map(function (h) { return SCAN_W / h; });
}

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ── גיליון ──
function sheetEl(ratio) {
  var f = el('figure', 'pg');
  var s = el('div', 'leaf');
  // היחס נגזר מהעמוד בזמן ריצה — משתנה CSS, וכלל ה-.sheet הוא שקורא אותו.
  s.style.setProperty('--ratio', String(ratio));
  f.appendChild(s);
  return { fig: f, sheet: s };
}

// תמונה שלא הגיעה — הודעה אחת, ולא אחת לכל עמוד.
var failAt = 0;
function scanFail() {
  if (Date.now() - failAt < 5000) return;
  failAt = Date.now();
  toast(navigator.onLine === false ? MSG_LOAD_OFF : MSG_LOAD_FAIL, TOAST_MS, 'bad');
}

// עמוד סרוק — נטען רק כשהוא מתקרב למסך, ועליו רצועות ההלבנה של מה שאינו שייך לשיעור.
// עמוד שסביב הטקסט שלו רקע לבן רחב — נחתך בתצוגה עד גבולות הדיו (CROP), והעמוד גדל עד קצה המסך בלי מתיחה:
// העלה ביחס של החלק החתוך, והתמונה עם רצועות ההלבנה — בתוך מסגרת (.crop) בגודל העמוד המלא, שהעלה מסתיר את שוליה.
// הראש והתחתית — לא יותר מהשוליים הרגילים של אותו ספר (החציון שלו): עמוד שהטקסט בו רק בחלקו (סוף פרק, סוף ספר)
// נשאר בצורת העמוד והטקסט במקומו שבו — ואינו נחתך לרצועה שיורדת למרכז המסך.
var cropCap = {};
function cropCapOf(f) {
  if (cropCap[f]) return cropCap[f];
  var v = Object.keys(CROP[f]).map(function (k) { return CROP[f][k]; });
  var med = function (i) { var a = v.map(function (c) { return c[i]; }).sort(function (x, y) { return x - y; }); return a[Math.floor(a.length / 2)] || 0; };
  return (cropCap[f] = [med(1) + 2, med(3) + 2]);
}
function scanCrop(path) {
  var m = /^([^/]+)\/(\d+)\.pdf$/.exec(path);
  var c = m && CROP[m[1]] ? CROP[m[1]][m[2]] || null : null;
  if (!c) return null;
  var cap = cropCapOf(m[1]);
  return [c[0], Math.min(c[1], cap[0]), c[2], Math.min(c[3], cap[1])];
}
// רשימת העמודים של שיעור בלי להציג אותו (app/keep.js) — אותן פונקציות שבונות את המסך, והתמונות נרשמות ואינן נטענות.
var _scans = null;
function scansOf(f) {
  var out = _scans = [];
  try { f(); } finally { _scans = null; }
  return out;
}
function scanSheet(path, ratio, whites, shade, crop) {
  if (_scans) { _scans.push(fileUrl(path)); return el('figure'); }
  var c = crop || scanCrop(path), cw = c ? 100 - c[0] - c[2] : 100, ch = c ? 100 - c[1] - c[3] : 100;
  var sh = sheetEl(c ? ratio * cw / ch : ratio);
  var box = sh.sheet;
  if (c) {
    box = el('div', 'crop');
    box.style.setProperty('--cl', (-c[0] * 100 / cw).toFixed(3) + '%');
    box.style.setProperty('--ct', (-c[1] * 100 / ch).toFixed(3) + '%');
    box.style.setProperty('--cw', (1e4 / cw).toFixed(3) + '%');
    box.style.setProperty('--ch', (1e4 / ch).toFixed(3) + '%');
    sh.sheet.dataset.crop = c.join(',');
    sh.sheet.appendChild(box);
  }
  var im = new Image();
  im.decoding = 'async'; im.alt = '';
  im.onerror = scanFail;
  box.appendChild(im);
  pageImg(im, fileUrl(path), sh.sheet);
  if (ALT_RE.test(path)) altWatch(sh.fig);
  (whites || []).forEach(function (r) {
    var w = el('div', shade ? 'wh shade' : 'wh');
    if (r.length === 3) {
      // רצועה משופעת — [ראש, תחתית] בקצה הימני, ו-r[2] — ההסטה בקצה השמאלי (עמוד שנסרק עקום).
      var t = Math.min(r[0], r[0] + r[2]), b = Math.max(r[1], r[1] + r[2]), H = b - t;
      var q = function (y) { return ((y - t) / H * 100).toFixed(3) + '%'; };
      w.style.setProperty('--top', t + '%');
      w.style.setProperty('--h', H + '%');
      w.style.setProperty('--clip', 'polygon(100% ' + q(r[0]) + ', 0 ' + q(r[0] + r[2]) + ', 0 ' + q(r[1] + r[2]) + ', 100% ' + q(r[1]) + ')');
      box.appendChild(w);
      return;
    }
    w.style.setProperty('--top', r[0] + '%');
    w.style.setProperty('--h', (r[1] - r[0]) + '%');
    if (r.length > 2) {
      w.style.setProperty('--left', r[2] + '%');
      w.style.setProperty('--w', r[3] + '%');
    }
    box.appendChild(w);
  });
  return sh.fig;
}

// עמוד שמחוץ לסריקה המרכזית — הושלם מדפוס אחר: טוסט קצר כשהוא נכנס למסך, פעם אחת לכל הצגה.
// תיקיית השלמה — קוד הספר, הכרך ואות המקור (g · v · x · l · t): laam7l · tnyt · tt2g · tt4g · yshv · thlv · thlx · dhyv; וגם hft — הפטרות החגים, דיהרנפורט.
// הפיצול של סריקה כפולה (s, tt4s) — מאותה סריקה, ובלי טוסט.
// טוסט באפליקציה — חמש שניות.
var TOAST_MS = 5000;
var ALT_RE = /^((laam|vil|hkd|mzv|mrh|tny|hyy|hyh|tt|mnh|sid|to|lt|sa|eyr|z|m|n|nz|k|t|yhsh|shm|mlk|ysh|yrm|yhz|tra|thl|msl|dan|dhy|mgl|zh|yl|mkl|oc|yr|tur|rf)\d*[gvxltmnw]|hft)\//;
var altIO = null, altAt = 0;
function altWatch(fig) {
  if (!('IntersectionObserver' in window)) return;
  if (!altIO) altIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      altIO.unobserve(e.target);
      // עמודים סמוכים מאותו דפוס — טוסט אחד, ולא אחד לכל עמוד.
      if (Date.now() - altAt < TOAST_MS + 3000) return;
      altAt = Date.now();
      toast(MSG_ALT_PAGE, TOAST_MS);
    });
  }, { threshold: 0.3 });
  altIO.observe(fig);
}

// כל עמודי תיקייה, או טווח ממנה.
function scanInto(box, dir, from, to) {
  var rs = scanRatios(dir), a = from || 1, b = Math.min(to || rs.length, rs.length);
  for (var k = a; k <= b; k++) box.appendChild(scanSheet(dir + '/' + k + '.pdf', rs[k - 1]));
}

// שיעורים בספר התניא — בסוף הפרק השבועי ובסוף השיעור היומי: כפתור, ועמודי הביאור של אותו קטע נפתחים בראש המסך, כמו מורה השיעור.
function sbtRow(box, kind, id) {
  var row = el('div', 'nextrow');
  var b = el('button', 'btn ghost', MSG_SBT_OPEN);
  b.setAttribute('data-act', 'sbt-toggle');
  b.setAttribute('data-k', kind);
  b.setAttribute('data-id', String(id));
  row.appendChild(b);
  box.appendChild(row);
}
function sbtFill(pages, kind, id) {
  var segs = kind === 'ch' ? [['sbt1'].concat(SBT_CH[id] || [])] : ((id >= 1000 ? SBT_DAY.L[id - 1000] : SBT_DAY.R[id]) || []);
  segs.forEach(function (g) { if (g.length === 3) scanInto(pages, g[0], g[1], g[2]); });
}

// לוח התיקון והערות ותיקונים אחרי השיעור — לכל אחד: כותרת ועמודיו, רק כשיש בו שורות לשיעור;
// ובלי שורות — אין כותרת ואין עמוד, אלא טוסט כשסוף השיעור נכנס למסך. secs — [[כותרת, פריטים, הודעה]].
function fixSections(pages, secs) {
  var empty = [];
  secs.forEach(function (sec) {
    var items = sec[1].filter(function (it) { return it.has; });
    if (!items.length) { empty.push(sec[2]); return; }
    var hd = el('div', 'sect');
    hd.appendChild(el('h3', null, sec[0]));
    pages.appendChild(hd);
    items.forEach(function (it) { pages.appendChild(tanyaSheet(it)); });
  });
  if (!empty.length) return;
  var end = sQ('.read-end');
  if (!end || !('IntersectionObserver' in window)) return;
  // חצי לפחות — העמוד הסמוך ברצועה נוגע במסך בשבר פיקסל, ושיעור בעמוד אחד היה מקפיץ את הטוסט כבר בכניסה.
  var io = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting && e.intersectionRatio >= 0.5; })) return;
    io.disconnect();
    empty.forEach(function (m, i) { setTimeout(function () { toast(m, TOAST_MS); }, i * 1200); });
  }, { threshold: 0.5 });
  io.observe(end);
}

// עמוד תניא — הכותרת שבראשו גלויה תמיד, ושורת הסימן שבתחתיתו — כשהשיעור ממשיך אל העמוד הבא: ההלבנה נחתכת אל המסגרת (TANYA_FRAME),
// בפרק ובתניא היומי כאחד. שיעור שנגמר לפני סוף העמוד — ההלבנה לרוחב העמוד מגיעה לתחתיתו ומכסה גם את שורת הסימן,
// כי המילה שבה מקדימה את העמוד הבא, ואותו השיעור אינו קורא.
function tanyaFramed(p, w) {
  var f = TANYA_FRAME[p];
  if (!f || !w) return w;
  var top = f[0], bot = f[1] || 100;
  return w.map(function (r) {
    var end = r.length === 2 && r[1] >= bot - 2 ? 100 : Math.min(r[1], bot);
    return [Math.max(r[0], top), end].concat(r.slice(2));
  }).filter(function (r) { return r[1] > r[0]; });
}
function tanyaSheet(item) { return scanSheet((/\//.test(item.p) ? item.p : 'tny/' + item.p) + '.pdf', 1 / (TANYA_RATIO[item.p] || 1.25), tanyaFramed(item.p, item.w)); }

// ── היום יום ──
// הבחירה — מקום היום בספר; הסדר מתשרי עד אלול, וכסלו אחד (א–יח מתש״ד, יט–כט מתש״ג).
var HY_STRIP = 12.5, HY_GAP = 0.6, HY_FOOT = 96.8;
var hyList = null;
function hyOrder() {
  if (hyList) return hyList;
  var at = {}, i = 0;
  HY_MONTHS.forEach(function (m) { for (var d = m[1]; d <= m[2]; d++) at[m[0] + '-' + d] = i++; });
  hyList = [];
  Object.keys(HY_NAMES).forEach(function (m) {
    for (var d = 1; d <= 30; d++) if (at[m + '-' + d] !== undefined) hyList.push({ i: at[m + '-' + d], m: m, d: d });
  });
  return hyList;
}

// ── חומש ──
function chumashCur() { return sPick(KEY_CHUMASH, CH.length); }

function chLabel(i) { return PARSHIOT[Math.floor(i / 7)] + ' · ' + ALIYOT[i % 7]; }

function chumashGroups() {
  return PARSHIOT.map(function (name, k) {
    return { title: name, items: ALIYOT.map(function (a, j) { return { i: k * 7 + j, num: a, name: name }; }) };
  });
}

// עמוד של תורה תמימה — או, כשחסר בסריקה ובמקומו כפיל, העמודים שמשלימים אותו מדפוס אחר (SCAN_SUB).
function ttSheets(dir, p, ratio, shade) {
  var sub = SCAN_SUB[dir + '/' + p];
  if (!sub) return [scanSheet(dir + '/' + p + '.pdf', ratio, null, shade)];
  return sub.map(function (s) { return scanSheet(s[0] + '/' + s[1] + '.pdf', SCAN_W / SCAN[s[0]][s[1] - 1], s[2], shade); });
}

// עמודי העלייה, שלמים.
function chSheets(i) {
  var r = CH[i], d = ttDir(r[0]), rs = scanRatios(d), out = [];
  for (var p = r[1]; p <= r[2]; p++) out.push.apply(out, ttSheets(d, p, rs[p - 1]));
  return out;
}

// ── שניים מקרא ──
function shnayimCur() { return sPick(KEY_SHNAYIM, PARSHIOT.length); }

function shnayimGroups() {
  return TANYA_BOOKS.map(function (b, k) {
    var end = k + 1 < TANYA_BOOKS.length ? TANYA_BOOKS[k + 1][1] : PARSHIOT.length, items = [];
    for (var i = b[1]; i < end; i++) items.push({ i: i, num: hebGematria(i + 1, ''), name: PARSHIOT[i] });
    return { title: b[0], items: items };
  });
}

// הפרשה — מתחילת הראשון ועד סוף השביעי, עמודים שלמים.
function shnayimSheets(c) {
  var a = CH[c * 7], b = CH[c * 7 + 6], d = ttDir(a[0]), rs = scanRatios(d), out = [];
  for (var p = a[1]; p <= b[2]; p++) out.push.apply(out, ttSheets(d, p, rs[p - 1]));
  return out;
}

// הפטרה — קטעי עמודים, וההלבנה של מה שאינו במנהג.
function haftaraSheets(segs) {
  return (segs || []).map(function (s) {
    var rs = scanRatios(s[0]);
    return scanSheet(s[0] + '/' + s[1] + '.pdf', rs[s[1] - 1], s[2]);
  });
}

function haftaraOf(c) { return HAFTAROT.P[c]; }

function hayomCur() { return sPick(KEY_HAYOM, HY.yi.length); }

function hyPos(i) { return hyOrder().map(function (x) { return x.i; }).indexOf(i); }

function hyLabel(i) { var x = hyOrder()[hyPos(i)]; return hebDayLabel(x.d) + ' ' + HY_NAMES[x.m]; }

// הקודם והבא בסדר השנה — אחרי כ״ט אלול חוזרים לא׳ תשרי.
function hyStep(i, k) { var L = hyOrder(); return L[(hyPos(i) + k + L.length) % L.length].i; }

function hayomGroups() {
  var out = [], last = null;
  hyOrder().forEach(function (x) {
    if (!last || last.m !== x.m) { last = { m: x.m, title: HY_NAMES[x.m], items: [] }; out.push(last); }
    last.items.push({ i: x.i, num: hebDayLabel(x.d), name: HY_NAMES[x.m] });
  });
  return out;
}

// אידיש — עמוד אחד ליום, והימים האחרים מולבנים ברצועות לרוחב העמוד, כי הקווים בסריקה עקומים.
function hyYiSheet(i) {
  var v = HY.yi[i], p = Math.floor(v / 10), slot = v % 10, seps = HY.seps[p] || [], w = [];
  if (slot > 0) seps[slot - 1].forEach(function (y, k) { w.push([0, y, k * HY_STRIP, HY_STRIP]); });
  if (slot < seps.length) seps[slot].forEach(function (y, k) { w.push([y, 100, k * HY_STRIP, HY_STRIP]); });
  return scanSheet('hyy/' + p + '.pdf', scanRatios('hyy')[p - 1], w);
}

// עברית — מראש היום עד ראש הבא, גם על פני עמודים; שורת אוצר החכמה שבתחתית מולבנת.
function hyHeSheets(i) {
  var a = HY.he[i], b = HY.he[i + 1] || HY.heEnd, last = b[1] <= 9 ? b[0] - 1 : b[0], out = [];
  for (var p = a[0]; p <= last; p++) {
    var w = [];
    if (p === a[0]) w.push([0, a[1] - HY_GAP]);
    w.push(p === b[0] ? [b[1] - HY_GAP, 100] : [HY_FOOT, 100]);
    out.push(scanSheet('hyh/' + p + '.pdf', scanRatios('hyh')[p - 1], w));
  }
  return out;
}

// ── הגדלה בשתי אצבעות ──
// בזמן הצביטה — transform בלבד, חלק; והעמוד מוצג כבר במקום ובגודל שבו יישאר: הגודל — מהצביטה,
// המיקום — נקודת המוקד מתחת לאצבעות, בגבולות הגלילה של הפריסה החדשה. בסוף נקבעים הרוחב והגלילה לאותו מקום בדיוק, בלי קפיצה ובלי החלקה.
var PZ_MAX = 4, PZ_SNAP = 1.05;
var pz = null;
function pzDist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
function pzMid(t) { return [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2]; }
// המקום של העלה בהגדלה z: גודל העלה בגודל הטבעי (wn · hn), והנקודה (fx · fy ביחס לעלה, בהגדלה z0) שצריכה לעמוד ב-(mx · my).
// מוגדל — הגלילה נחתכת בקצוות, ועלה קטן מהמסגרת עומד באמצעה; בגודל הטבעי — במרכז, כמו בפריסה.
function pzPlace(box, wn, hn, z0, z, fx, fy, mx, my) {
  var B = box.getBoundingClientRect(), bw = box.clientWidth, bh = box.clientHeight, w = wn * z, h = hn * z, k = z / z0;
  // לרוחב העמוד ארוך מהמסך גם בגודלו — ונשאר במקום שנגלל אליו
  if (z <= 1) {
    var s1 = hn > bh ? Math.min(Math.max(0, B.top - (my - fy / z0)), hn - bh) : 0;
    return { z: 1, left: B.left + (bw - wn) / 2, top: B.top + (hn > bh ? -s1 : (bh - hn) / 2), w: wn, h: hn, st: s1 };
  }
  var cw = Math.max(w, bw), lx = (cw - w) / 2, ty = Math.max(0, (bh - h) / 2);
  var sl = Math.min(Math.max(0, B.left + lx - (mx - fx * k)), cw - bw);
  var st = Math.min(Math.max(0, B.top + ty - (my - fy * k)), Math.max(0, h - bh));
  return { z: z, left: B.left + lx - sl, top: B.top + ty - st, w: w, h: h, sl: sl, st: st, ty: ty };
}
function pzApply(box, leaf, g) {
  if (g.z <= 1) {
    box.classList.remove('zoomed'); box.style.removeProperty('--z'); delete box.dataset.z;
    leaf.style.marginTop = '';
    box.scrollTop = g.st;
    return;
  }
  box.dataset.z = String(g.z);
  box.style.setProperty('--z', String(g.z));
  box.classList.add('zoomed');
  leaf.style.marginTop = g.ty ? g.ty + 'px' : '';
  box.scrollLeft = g.sl;
  box.scrollTop = g.st;
}
function pinchStart(e) {
  if (e.touches.length !== 2) return;
  var box = e.target.closest && e.target.closest('.read .pages .pg');
  if (!box) return;
  var leaf = box.querySelector('.leaf'), t = e.touches, m = pzMid(t);
  if (!leaf) return;
  leaf.style.transform = '';
  var lr = leaf.getBoundingClientRect(), z0 = +box.dataset.z || 1;
  // הנקודה שבין האצבעות, ביחס לעלה — הצביטה מגדילה סביבה
  pz = { box: box, leaf: leaf, d0: pzDist(t), z0: z0, z: z0, r0: lr, wn: lr.width / z0, hn: lr.height / z0, fx: m[0] - lr.left, fy: m[1] - lr.top, g: null };
  leaf.style.transformOrigin = '0 0';
}
function pinchMove(e) {
  if (!pz || e.touches.length !== 2) return;
  e.preventDefault();
  var z = Math.min(PZ_MAX, Math.max(1, pz.z0 * pzDist(e.touches) / pz.d0));
  if (z < PZ_SNAP) z = 1;
  var m = pzMid(e.touches), g = pzPlace(pz.box, pz.wn, pz.hn, pz.z0, z, pz.fx, pz.fy, m[0], m[1]);
  pz.z = z; pz.g = g;
  pz.leaf.style.transform = 'translate(' + (g.left - pz.r0.left) + 'px,' + (g.top - pz.r0.top) + 'px) scale(' + (z / pz.z0) + ')';
}
function pinchEnd() {
  if (!pz) return;
  var p = pz;
  pz = null;
  p.leaf.style.transform = '';
  if (!p.g || Math.abs(p.z / p.z0 - 1) < 0.02) return;
  pzApply(p.box, p.leaf, p.g);
  p.box.dataset.zd = '0'; // הוגדל בצביטה — הקשה כפולה מחזירה לגודל הטבעי
}

// העמודים המוגדלים חוזרים לגודלם — במעבר לעמוד הסמוך; הקשה אחת אינה נוגעת בהגדלה.
function pinchReset() {
  var zs = document.querySelectorAll('.read .pages .pg.zoomed');
  zs.forEach(function (box) {
    var st = box.scrollTop / (+box.dataset.z || 1); // לרוחב — אותו מקום בעמוד, גם בגודלו
    box.classList.remove('zoomed');
    box.style.removeProperty('--z');
    delete box.dataset.z;
    var leaf = box.querySelector('.leaf');
    if (leaf) leaf.style.marginTop = '';
    box.scrollTop = st;
  });
}

// הקשה כפולה על עמוד — הגדלה סביב נקודת ההקשה בשלוש פעימות (1 ⟵ 2 ⟵ 3 ⟵ 4), ובמקסימום — הקטנה באותן פעימות עד הגודל הטבעי;
// ועמוד שהוגדל בצביטה — חוזר בה מיד לגודל הטבעי.
// הקשה בודדת ממתינה רגע (PZ_TAP_MS) כדי שלא תבלבל הקשה כפולה: רק בלי הקשה שנייה — השורות מופיעות או נאספות.
var PZ_TAP_MS = 280, PZ_TAP_PX = 40;
var pzTap = { x: 0, y: 0, t: 0, timer: null, lx: 0, ly: 0 };
document.addEventListener('pointerdown', function (e) { pzTap.lx = e.clientX; pzTap.ly = e.clientY; }, true);
function pzZoomTo(box, z, mx, my) {
  var leaf = box.querySelector('.leaf');
  if (!leaf) return;
  var lr = leaf.getBoundingClientRect(), z0 = +box.dataset.z || 1;
  pzApply(box, leaf, pzPlace(box, lr.width / z0, lr.height / z0, z0, z, mx - lr.left, my - lr.top, mx, my));
}
function readTap(single) {
  var now = Date.now(), x = pzTap.lx, y = pzTap.ly;
  if (pzTap.timer && now - pzTap.t < PZ_TAP_MS + 120 && Math.hypot(x - pzTap.x, y - pzTap.y) < PZ_TAP_PX) {
    clearTimeout(pzTap.timer); pzTap.timer = null;
    var el = document.elementFromPoint(x, y), box = el && el.closest && el.closest('.read .pages .pg');
    if (!box) return;
    var z = +box.dataset.z || 1, dir = +box.dataset.zd || 1;
    if (z >= PZ_MAX) dir = -1; else if (z <= 1) dir = 1;
    var next = z > 1 && box.dataset.zd === '0' ? 1 : dir > 0 ? Math.min(PZ_MAX, Math.floor(z + 1e-6) + 1) : Math.max(1, Math.ceil(z - 1e-6) - 1);
    box.dataset.zd = String(next >= PZ_MAX ? -1 : next <= 1 ? 1 : dir);
    pzZoomTo(box, next, x, y);
    return;
  }
  pzTap.x = x; pzTap.y = y; pzTap.t = now;
  clearTimeout(pzTap.timer);
  pzTap.timer = setTimeout(function () { pzTap.timer = null; single(x, y); }, PZ_TAP_MS);
}

// עמוד מוגדל שנגלל עד קצהו — גרירה שנמשכת מעבר לקצה עוברת לעמוד הסמוך, כמו ההחלקה בעמוד בגודלו:
// בקצה השמאלי, גרירה ימינה — לעמוד הבא (הספר מימין לשמאל); בקצה הימני, גרירה שמאלה — לקודם.
// הגלילה של העמוד אינה עוברת לרצועה (overscroll-behavior), והמעבר כאן בלבד — פעם אחת בכל גרירה; העמוד שנעזב חוזר לגודלו.
var PZ_FLIP = 48;
var pzs = null;
function pzSwipeStart(e) {
  pzs = null;
  if (e.touches.length !== 1) return;
  var box = e.target.closest && e.target.closest('.read .pages .pg.zoomed');
  if (box) pzs = { box: box, lx: e.touches[0].clientX, dir: 0, ex: null, ey: 0 };
}
function pzSwipeMove(e) {
  if (!pzs) return;
  if (e.touches.length !== 1 || !pzs.box.classList.contains('zoomed')) { pzs = null; return; }
  var p = pzs, t = e.touches[0], x = t.clientX, dx = x - p.lx;
  p.lx = x;
  var dir = dx > 0 ? 1 : dx < 0 ? -1 : p.dir;
  if (dir !== p.dir) { p.dir = dir; p.ex = null; }
  if (!dir) return;
  // האצבע ימינה מגלה את הצד השמאלי של העמוד — הקצה הוא הקצה שאליו נגללים.
  var leaf = p.box.querySelector('.leaf'), b = p.box.getBoundingClientRect(), l = leaf ? leaf.getBoundingClientRect() : b;
  var edge = dir > 0 ? l.left >= b.left - 1 : l.right <= b.right + 1;
  if (!edge) { p.ex = null; return; }
  if (p.ex === null) { p.ex = x; p.ey = t.clientY; return; }
  var gx = (x - p.ex) * dir, gy = Math.abs(t.clientY - p.ey);
  if (gx < PZ_FLIP || gx < gy * 1.5) return;
  pzs = null;
  var to = dir > 0 ? p.box.nextElementSibling : p.box.previousElementSibling;
  if (!to) return;
  // העמוד שנעזב חוזר לגודלו
  pinchReset();
  to.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
}

// ── במחשב: Ctrl והגלגלת (וצביטה במשטח המגע, שמגיעה כאותו אירוע) — הגדלת העמוד סביב הסמן, במקום הגדלת כל החלון ──
// הצעדים מצטברים: צעד קטן מ-PZ_SNAP לבדו היה חוזר בכל פעם לגודל הטבעי. עד PZ_MAX, וכמו בצביטה — הקשה כפולה מחזירה.
var PZ_WHEEL_MS = 400;
var pzw = null;
function pzWheel(e) {
  if (!e.ctrlKey && !e.metaKey) return;
  var box = e.target.closest && e.target.closest('.read .pages .pg');
  if (!box || !box.querySelector('.leaf')) return;
  e.preventDefault();
  var now = Date.now(), dy = e.deltaMode ? e.deltaY * 33 : e.deltaY;
  if (!pzw || pzw.box !== box || now - pzw.t > PZ_WHEEL_MS) pzw = { box: box, z: +box.dataset.z || 1, raf: 0 };
  // גלגלת — צעד אחד גדול; משטח מגע — הרבה צעדים קטנים
  pzw.z = Math.min(PZ_MAX, Math.max(1, pzw.z * Math.exp(-dy * (Math.abs(dy) < 50 ? 0.01 : 0.002))));
  pzw.t = now; pzw.x = e.clientX; pzw.y = e.clientY;
  if (pzw.raf) return;
  var w = pzw;
  w.raf = requestAnimationFrame(function () {
    w.raf = 0;
    if (!box.isConnected) return;
    var z = w.z < PZ_SNAP ? 1 : w.z;
    if (z === (+box.dataset.z || 1)) return;
    pzZoomTo(box, z, w.x, w.y);
    box.dataset.zd = '0';
  });
}
// ── במחשב: גרירת עמוד מוגדל בעכבר — גוללת אותו, ומעבר לקצה — לעמוד הסמוך, כמו באצבע ──
var pzm = null;
function pzMouse(e) { return { target: e.target, touches: [{ clientX: e.clientX, clientY: e.clientY }] }; }
function pzMouseDown(e) {
  pzm = null;
  if (e.button !== 0) return;
  var box = e.target.closest && e.target.closest('.read .pages .pg.zoomed');
  if (!box) return;
  pzm = { box: box, x: e.clientX, y: e.clientY, sl: box.scrollLeft, st: box.scrollTop, on: false };
  pzSwipeStart(pzMouse(e));
}
function pzMouseMove(e) {
  var m = pzm;
  if (!m) return;
  // הכפתור שוחרר מחוץ לחלון
  if (!(e.buttons & 1)) { pzMouseUp(); return; }
  var dx = e.clientX - m.x, dy = e.clientY - m.y;
  if (!m.on && Math.hypot(dx, dy) < 5) return;
  if (!m.on) { m.on = true; document.body.classList.add('pz-drag'); }
  if (!m.box.classList.contains('zoomed')) return;
  m.box.scrollLeft = m.sl - dx;
  m.box.scrollTop = m.st - dy;
  pzSwipeMove(pzMouse(e));
}
function pzMouseUp() {
  var m = pzm;
  pzm = null; pzs = null;
  document.body.classList.remove('pz-drag');
  if (m && m.on) clickSkip();
}
// הלחיצה שבסוף גרירה בעכבר אינה הקשה
function clickSkip() {
  var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
  document.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(function () { document.removeEventListener('click', stop, true); }, 0);
}

// הרצועה — כפתורי הסוף (והכפתור שבתוך השיעור, כמו מהדורת וילנא) עוברים לעמוד אחרון ברצף העמודים.
function stripEnd() {
  var now = sQ('#now-body'), pages = now && now.querySelector(':scope > .pages'), end = sQ('.read-end');
  if (!pages || pages.querySelector('.pg-end')) return;
  var rows = now.querySelectorAll(':scope > .nextrow');
  // בלי כפתורי סוף (הפרקים האישיים בתהלים) — אין עמוד אחרון: עמוד ריק בסוף הרצף נראה כעמוד חסר.
  if (!end && !rows.length) return;
  var last = el('div', 'pg-end');
  rows.forEach(function (r) { last.appendChild(r); });
  if (end) last.appendChild(end);
  pages.appendChild(last);
}

function tanyaChapter(c) { return TANYA_CHAPTERS[c]; }

export { clickSkip, pzWheel, pzMouseDown, pzMouseMove, pzMouseUp, scansOf, coverUrl, coverCss, lessonHas, lessonOf, tintSet, selKey, sOwnOnly, swOn, sbtFill, sbtRow, lessonShare, TOAST_MS, stripEnd, scanSheet, ttSheets, sPickRawAny, fixSections, PICKERS, topSecHTML, haftaraOf, haftaraSheets, shnayimCur, shnayimSheets, chLabel, chSheets, chumashCur, el, fileUrl, hayomCur, hyHeSheets, hyLabel, hyStep, hyYiSheet, lessonAppHref, lessonOpen, lessonPickOpen, localPut, pickerFilter, pinchEnd, pinchMove, pinchStart, pzSwipeMove, readTap, pzSwipeStart, pickerOpen, pushSoon, rambamCur, rambamInto, rambamLabel, readBarHTML,
         sLive, sPendKey, sPendKeyOf, sPick, sPickSet, sQ, sStripRows, sSyncNow, sSyncPull,
         scanInto, sTableMeta, tanyaChapName, tanyaChapter, tanyaCur, tanyaLabel, tanyaSheet, tyCur, tyDay, tyLabel, tyMorehPages, tyShowSet, tyStep };
