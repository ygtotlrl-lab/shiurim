// app/pdf.js — עמוד סרוק: קובץ PDF לכל עמוד (שחור-לבן, CCITT G4, בלי אובדן), שנפתח כאן לתמונה (BMP של ביט אחד) בזיכרון.
// בלי ספריה ובלי מסמך שנפתח בדפדפן: הקבצים כולם באותו מבנה — תמונה אחת בעמוד אחד — והפענוח הוא אותו תקן (ITU-T T.6).
// השאר — הדפדוף, השיתוף, ההגדלה — מקבלים תמונה רגילה.

// ── קודי הריצות — אורך הריצה הוא המקום ברשימה: 0–63, ואחריהן 64–1728 בכפולות של 64 ──
var RUN_W = ('00110101 000111 0111 1000 1011 1100 1110 1111 10011 10100 00111 01000 001000 000011 110100 110101 101010 101011 0100111 0001100 0001000 0010111 0000011 0000100 0101000 0101011 0010011 0100100 0011000 00000010 00000011 00011010 00011011 00010010 00010011 00010100 00010101 00010110 00010111 00101000 00101001 00101010 00101011 00101100 00101101 00000100 00000101 00001010 00001011 01010010 01010011 01010100 01010101 00100100 00100101 01011000 01011001 01011010 01011011 01001010 01001011 00110010 00110011 00110100 ' +
  '11011 10010 010111 0110111 00110110 00110111 01100100 01100101 01101000 01100111 011001100 011001101 011010010 011010011 011010100 011010101 011010110 011010111 011011000 011011001 011011010 011011011 010011000 010011001 010011010 011000 010011011').split(' ');
var RUN_B = ('0000110111 010 11 10 011 0011 0010 00011 000101 000100 0000100 0000101 0000111 00000100 00000111 000011000 0000010111 0000011000 0000001000 00001100111 00001101000 00001101100 00000110111 00000101000 00000010111 00000011000 000011001010 000011001011 000011001100 000011001101 000001101000 000001101001 000001101010 000001101011 000011010010 000011010011 000011010100 000011010101 000011010110 000011010111 000001101100 000001101101 000011011010 000011011011 000001010100 000001010101 000001010110 000001010111 000001100100 000001100101 000001010010 000001010011 000000100100 000000110111 000000111000 000000100111 000000101000 000001011000 000001011001 000000101011 000000101100 000001011010 000001100110 000001100111 ' +
  '0000001111 000011001000 000011001001 000001011011 000000110011 000000110100 000000110101 0000001101100 0000001101101 0000001001010 0000001001011 0000001001100 0000001001101 0000001110010 0000001110011 0000001110100 0000001110101 0000001110110 0000001110111 0000001010010 0000001010011 0000001010100 0000001010101 0000001011010 0000001011011 0000001100100 0000001100101').split(' ');
// 1792–2560 — משותפים לשני הצבעים
var RUN_X = '00000001000 00000001100 00000001101 000000010010 000000010011 000000010100 000000010101 000000010110 000000010111 000000011100 000000011101 000000011110 000000011111'.split(' ');
// המצבים: P — מעבר · H — ריצות · V — אנכי, בהיסט 3−…3
var MODES = { '1': 0, '011': 1, '010': -1, '000011': 2, '000010': -2, '0000011': 3, '0000010': -3, '0001': 8, '001': 9 };

// טבלת חיפוש בגודל 2^bits: ערך ×16 ועוד אורך הקוד
function table(bits, put) {
  var t = new Int32Array(1 << bits);
  put(function (code, v) {
    var n = code.length, a = parseInt(code, 2) << (bits - n);
    for (var i = 0; i < 1 << (bits - n); i++) t[a + i] = (v + 16) * 16 + n;
  });
  return t;
}
function runs(list) {
  return table(13, function (add) {
    list.forEach(function (c, i) { add(c, i < 64 ? i : (i - 63) * 64); });
    RUN_X.forEach(function (c, i) { add(c, 1792 + i * 64); });
  });
}
var T_W = runs(RUN_W), T_B = runs(RUN_B);
var T_M = table(7, function (add) { Object.keys(MODES).forEach(function (c) { add(c, MODES[c]); }); });

// הפענוח — d הזרם, w · h המידות; put(y, קצות הריצות) — שורה: [תחילת שחור, סופו, …]
function g4(d, w, h, put) {
  var bit = 0, end = d.length * 8;
  function peek(n) {
    var i = bit >> 3, v = ((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3]) << (bit & 7);
    return v >>> (32 - n);
  }
  function run(t) {
    var sum = 0;
    for (;;) {
      var e = t[peek(13)], v = (e >> 4) - 16;
      if (!e) throw new Error('run');
      bit += e & 15; sum += v;
      if (v < 64) return sum;
    }
  }
  var ref = new Int32Array(w + 4), cur = new Int32Array(w + 4), rn = 0;
  ref[0] = ref[1] = ref[2] = w;
  for (var y = 0; y < h; y++) {
    var a0 = -1, black = 0, n = 0, b = 0;
    while (a0 < w) {
      if (bit >= end) throw new Error('end');
      // b1 — השינוי הראשון בשורה שמעל, מימין ל-a0, אל הצבע ההפוך
      while (b > 1 && ref[b - 2] > a0) b -= 2;
      if ((b & 1) !== black) b = b ? b - 1 : b + 1;
      while (ref[b] <= a0 && ref[b] < w) b += 2;
      var e = T_M[peek(7)], m = (e >> 4) - 16;
      if (!e) throw new Error('mode');
      bit += e & 15;
      if (m === 8) { a0 = b + 1 <= rn ? ref[b + 1] : w; continue; }
      if (m === 9) {
        var s = Math.max(a0, 0), r1 = run(black ? T_B : T_W), r2 = run(black ? T_W : T_B);
        cur[n++] = Math.min(w, s + r1); cur[n++] = a0 = Math.min(w, s + r1 + r2);
        continue;
      }
      a0 = Math.min(w, ref[b] + m);
      cur[n++] = a0; black ^= 1;
    }
    rn = n; cur[n] = cur[n + 1] = cur[n + 2] = w;
    put(y, cur, n);
    var t = ref; ref = cur; cur = t;
  }
}

// ה-PDF ⟵ BMP: המידות והזרם מתוך המילון של התמונה, והשורות מלמטה למעלה
function pageBmp(buf) {
  var d = new Uint8Array(buf), s = '', at, i;
  for (i = 0; i < Math.min(d.length, 1500); i++) s += String.fromCharCode(d[i]);
  var img = s.slice(s.indexOf('/Subtype/Image')), num = function (k) { return +(new RegExp('/' + k + ' (\\d+)').exec(img) || [])[1]; };
  var w = num('Width'), h = num('Height'), len = num('Length');
  at = s.length - img.length + img.indexOf('stream\n') + 7;
  if (!w || !h || !len) throw new Error('pdf');
  var row = ((w + 31) >> 5) * 4, out = new Uint8Array(62 + row * h), v = new DataView(out.buffer);
  out[0] = 66; out[1] = 77;
  v.setUint32(2, out.length, true); v.setUint32(10, 62, true); v.setUint32(14, 40, true);
  v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 1, true);
  v.setUint32(46, 2, true); v.setUint32(54, 0xffffff, true); // 0 — לבן, 1 — שחור
  g4(d.subarray(at, at + len), w, h, function (y, c, n) {
    var o = 62 + (h - 1 - y) * row;
    for (var k = 0; k < n; k += 2) {
      var x0 = c[k], x1 = k + 1 < n ? c[k + 1] : w;
      if (x1 <= x0) continue;
      var p = x0 >> 3, q = x1 >> 3, l = 255 >> (x0 & 7), r = 255 << (8 - (x1 & 7)) & 255;
      if (p === q) { out[o + p] |= l & r; continue; }
      out[o + p] |= l;
      for (p++; p < q; p++) out[o + p] = 255;
      if (r) out[o + q] |= r;
    }
  });
  return out;
}

// ── התמונה של העמוד ──
// הכתובת בזיכרון — אחת לכל קובץ, ומשמשת כל מי שמציג אותו; מעל PAGES_MAX יורד הישן שאינו במסך.
var PAGES_MAX = 60, pages = new Map();
function pageUrl(u) {
  var p = pages.get(u);
  if (p) { pages.delete(u); pages.set(u, p); return p; }
  p = fetch(u).then(function (r) {
    if (!r.ok) throw new Error('http ' + r.status);
    return r.arrayBuffer();
  }).then(function (b) { return URL.createObjectURL(new Blob([pageBmp(b)], { type: 'image/bmp' })); });
  pages.set(u, p);
  p.catch(function () { if (pages.get(u) === p) pages.delete(u); });
  if (pages.size > PAGES_MAX) pagesTrim();
  return p;
}
function pagesTrim() {
  var used = {};
  document.querySelectorAll('img[data-u]').forEach(function (im) { used[im.dataset.u] = 1; });
  pages.forEach(function (p, u) {
    if (used[u] || pages.size <= PAGES_MAX) return;
    pages.delete(u);
    p.then(function (x) { URL.revokeObjectURL(x); }, function () {});
  });
}
function pageLoad(im) {
  if (im.src) return Promise.resolve();
  return pageUrl(im.dataset.u).then(function (x) { im.src = x; }, function (e) { console.warn('[page]', im.dataset.u, e); if (im.onerror) im.onerror(e); });
}
// נטען כשהוא מתקרב למסך, ואיתו שני העמודים שלפניו ושאחריו — כך שהדפדוף מגלה עמוד מוכן; עמוד שלא הגיע — שוב כשחוזרים אליו.
// הנמדד הוא הגיליון ולא התמונה: תמונה שעוד לא נטענה — בלי גובה, ובעמוד שנחתך היא מחוץ לחיתוך ואינה נראית לעולם.
var NEAR = 2, io = null;
function pageImg(im, u, sheet) {
  im.dataset.u = u;
  if (!io) io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var me = e.target.querySelector('img[data-u]'), box = e.target.closest('.pages');
      if (!me) return;
      var all = box ? [].slice.call(box.querySelectorAll('img[data-u]')) : [me], i = all.indexOf(me);
      pageLoad(me).then(function () {
        if (me.src) io.unobserve(e.target);
        all.slice(Math.max(0, i - NEAR), i + NEAR + 1).forEach(pageLoad);
      });
    });
  });
  io.observe(sheet);
}

export { pageBmp, pageImg, pageLoad, pageUrl };
