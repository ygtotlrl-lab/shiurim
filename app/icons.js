// app/icons.js — סט האייקונים של הממשק: קו אחד, פינות מעוגלות, בצבע הטקסט
// כולם באותה רשת (24) ובאותו עובי קו — אמוג׳י מתחלף בין מערכות ההפעלה ואינו נשמע לצבע.
import { iconSet, shellIcon } from '../core/icons.js';
var PATHS = {
  // הכניסה, המשתמשים וההתראות — הליבה מציירת אותם (shellIcon)
  bell:     '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  user:     '<circle cx="12" cy="8.5" r="3.8"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
  power:    '<path d="M12 3.5v8"/><path d="M7 6.5a7 7 0 1 0 10 0"/>',
  logout:   '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/>',
  plus:     '<path d="M12 5v14M5 12h14"/>',
  save:     '<path d="M5 4h11.5L20 7.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/>',
  // אייקוני המצב — טוסט · כותרת · כפתור עסוק · סרגל הסנכרון (stIcon בליבה)
  good:     '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.6"/>',
  bad:      '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/>',
  warn:     '<path d="M10.3 4.4L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.5M12 17.4v.1"/>',
  off:      '<path d="M3 3l18 18"/><path d="M8.6 16.3a5 5 0 0 1 6.8 0"/><path d="M5.2 12.8a10 10 0 0 1 4-2.3M18.8 12.8a10 10 0 0 0-2.4-1.7"/><path d="M2 9.2a15 15 0 0 1 4.3-2.6M22 9.2a15 15 0 0 0-10.6-4"/><path d="M12 19.8v.1"/>',
  wait:     '<path d="M7 3h10M7 21h10"/><path d="M8 3v3.2a4 4 0 0 0 1.4 3L12 12l2.6-2.8A4 4 0 0 0 16 6.2V3"/><path d="M8 21v-3.2a4 4 0 0 1 1.4-3L12 12l2.6 2.8a4 4 0 0 1 1.4 3V21"/>',
  refresh:  '<path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5"/><path d="M20 3.5v5h-5"/>',
  scroll: '<path d="M7 4h11v14a2 2 0 0 1-2 2H6"/><path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2"/><path d="M10 9h5M10 13h5"/>',
  home:   '<path d="M3 11.25 12 3.5l9 7.75"/><path d="M5.5 9.5v11h13v-11"/><path d="M9.75 20.5v-5.5h4.5v5.5"/>',
  settings: '<path d="M17.76 9.43 L20.0 10.12 L20.0 13.88 L17.76 14.57 L17.89 14.26 L18.99 16.33 L16.33 18.99 L14.26 17.89 L14.57 17.76 L13.88 20.0 L10.12 20.0 L9.43 17.76 L9.74 17.89 L7.67 18.99 L5.01 16.33 L6.11 14.26 L6.24 14.57 L4.0 13.88 L4.0 10.12 L6.24 9.43 L6.11 9.74 L5.01 7.67 L7.67 5.01 L9.74 6.11 L9.43 6.24 L10.12 4.0 L13.88 4.0 L14.57 6.24 L14.26 6.11 L16.33 5.01 L18.99 7.67 L17.89 9.74Z"/><circle cx="12" cy="12" r="3"/>',
  down:   '<path d="M6 9l6 6 6-6"/>',
  out:    '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6l4.6 4.6"/>',
  close:  '<path d="M6 6l12 12M18 6L6 18"/>',
  share:  '<path d="M12 4v10.5"/><path d="M7.5 8.5 12 4 16.5 8.5"/><path d="M8.5 11H5v9h14v-9h-3.5"/>',
  chart:  '<rect x="8.75" y="4" width="6.5" height="4.5" rx="1"/><rect x="4" y="15.5" width="6.5" height="4.5" rx="1"/><rect x="13.5" y="15.5" width="6.5" height="4.5" rx="1"/><path d="M12 8.5v3.5M7.25 15.5V12h9.5v3.5"/>',
  books:  '<path d="M16 4h4v16h-4z"/><path d="M10 4h4v16h-4z"/><path d="M8.5 5.5l-3.6-.9-3 14.6 3.6.9z"/>',
  edit:   '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  book:   '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5"/><path d="M12 6c2-1.5 5-2 8-1.5V19c-3-.5-6 0-8 1.5"/><path d="M12 6v14.5"/>'
};

// הצייר — core/icons.js, גוף אחד בכולן; כאן רק הסט.
var icon = iconSet(PATHS);
shellIcon('close', icon('close')); // ✕ של המעטפת והליבה — מהסט של האפליקציה
shellIcon('refresh', icon('refresh')); // באנר העדכון
['good', 'bad', 'warn', 'off', 'wait'].forEach(function (n) { shellIcon(n, icon(n)); }); // אייקוני המצב
['bell', 'user', 'power', 'logout', 'plus', 'save'].forEach(function (n) { shellIcon(n, icon(n)); }); // הכניסה והמשתמשים וההתראות

export { icon };
