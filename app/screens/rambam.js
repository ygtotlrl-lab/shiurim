// app/screens/rambam.js — רמב״ם: שלושה פרקים ליום, לפי מורה השיעור
import { esc } from '../../core/ui.js';
import { MSG_MOREH, MSG_NEXT_LESSON, MSG_PREV_LESSON, MSG_RAMBAM_3, MSG_VIL_OPEN, MSG_VIL_TITLE } from '../constants.js';
import { el, rambamCur, rambamInto, rambamLabel, readBarHTML, scanInto, sQ, topSecHTML } from '../domain.js';
import { RAMBAM_LESSONS, VILNA } from '../data.js';

function rambamScreenHTML() {
  var c = rambamCur();
  return readBarHTML('rambam', MSG_RAMBAM_3, esc(rambamLabel(c))) +
    topSecHTML('moreh', MSG_MOREH) + topSecHTML('vil', MSG_VIL_TITLE) +
    '<div class="lesson read" id="now-body" data-id="' + c + '" data-act="read-toggle"></div>' +
    '<div class="read-end">' +
    (c > 0 ? '<button class="btn ghost" data-act="rambam-next" data-id="' + (c - 1) + '">' + esc(MSG_PREV_LESSON) + '</button>' : '') +
    (c + 1 < RAMBAM_LESSONS.length ? '<button class="btn" data-act="rambam-next" data-id="' + (c + 1) + '">' + esc(MSG_NEXT_LESSON) + '</button>' : '') +
    '</div>';
}

// גוף השיעור — עמודי רמב״ם לעם, וכפתור מהדורת וילנא שנפתחת בראש המסך.
function rambamFill(box) {
  var i = +box.dataset.id;
  var pages = el('div', 'pages');
  box.appendChild(pages);
  rambamInto(pages, i);
  var row = el('div', 'nextrow');
  var b = el('button', 'btn ghost', MSG_VIL_OPEN);
  b.setAttribute('data-act', 'vilna-toggle');
  b.setAttribute('data-id', String(i));
  row.appendChild(b);
  box.appendChild(row);
}

function rambamMount() {
  var now = sQ('#now-body');
  if (now) rambamFill(now);
}

// מהדורת וילנא — בראש המסך, כמו מורה השיעור, ונסגרת ב-✕: חלק שנפתח מתחת לשיעור אינו מאפשר לחזור אליו.
function rambamVilnaFill(pages, i) {
  (VILNA[i] || []).forEach(function (seg) { scanInto(pages, 'vil' + seg[0], seg[1], seg[2]); });
}

// מורה השיעור — mrh (משנה תורה, שלושה פרקים), ומהבורר של ספר המצוות — mrs.
function rambamMorehFill(box, dir) { scanInto(box, dir || 'mrh'); }

export { rambamFill, rambamMorehFill, rambamMount, rambamScreenHTML, rambamVilnaFill };
