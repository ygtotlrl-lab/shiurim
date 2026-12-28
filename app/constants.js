// app/constants.js — הנתונים: שמות הטבלאות, המחרוזות, הקבועים ומפת השיעורים
import { appConfigure } from '../core/util.js';

// ── מסירת התצורה ──
// כאן הנתונים שהליבה קוראת, והחיווט — ב-main.js; הקובץ הזה נטען ראשון, לפני כל קריאה לליבה.
// העידן עולה בשינוי צורת רשומה או מפתחה, ושינוי שם טבלה הוא שינוי כזה — המראה ממופתחת בשם.
var DATA_ERA = 1;

appConfigure({ DATA_ERA: DATA_ERA });

var SUPABASE_URL = self.APP.supabase.url;

var SUPABASE_ANON_KEY = self.APP.supabase.key;

// הסריקות יושבות במאגר קבצים לכל לימוד, באותו origin — נפחן עובר את תקרת האתר ב-GitHub Pages, 1GB.
var MT_URL = 'https://ygtotlrl-lab.github.io/shiurim-mishneh-torah/';

var TANYA_URL = 'https://ygtotlrl-lab.github.io/shiurim-tanya/';
// שיעורים בספר התניא (וינברג, יידיש) — מאגר משלו: sbt1 לקוטי אמרים · sbt3 שער היחוד והאמונה ואגרת התשובה · sbt4 אגרת הקודש וקונטרס אחרון
var SBT_URL = 'https://ygtotlrl-lab.github.io/shiurim-shiurim-besefer-hatanya/';

var HY_URL = 'https://ygtotlrl-lab.github.io/shiurim-hayom-yom/';

var CH_URL = 'https://ygtotlrl-lab.github.io/shiurim-chumash/';

// ── הודעות ──
var MSG_RAMBAM = 'רמב״ם';
var MSG_RAMBAM_3 = 'שלושה פרקים';

var MSG_TANYA_WEEK = 'פרק תניא שבועי';

var MSG_HAYOM_YOM = 'היום יום';

var MSG_NEXT_DAY = 'ליום הבא ‹';

var MSG_PREV_DAY = '› ליום הקודם';

var MSG_PICK_DAY_TITLE = 'בחירת יום';

var MSG_CHUMASH = 'חומש יומי';

var MSG_PICK_ALIYAH_TITLE = 'בחירת עלייה';

var MSG_NEXT_ALIYAH = 'לעלייה הבאה ‹';

var MSG_PREV_ALIYAH = '› לעלייה הקודמת';

var ALIYOT = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי'];

var MSG_SOON = 'בקרוב';

var MSG_NEXT_LESSON = 'לשיעור הבא ‹';

var MSG_NEXT_PARASHA = 'לפרשה הבאה: ';

var MSG_PREV_LESSON = '› לשיעור הקודם';

var MSG_PREV_PARASHA = 'לפרשה הקודמת: ';

var MSG_MOREH = 'מורה שיעור שנתי';

var MSG_MOREH_OPEN = 'פתיחת מורה שיעור שנתי';

var MSG_VIL_OPEN = 'פתיחת מהדורת וילנא';
var MSG_SBT_OPEN = 'פתיחת שיעורים בספר התניא';
var MSG_SBT_TITLE = 'שיעורים בספר התניא';

var MSG_VIL_TITLE = 'מהדורת וילנא';

var MSG_BOOKS_TITLE = 'החלפת ספר';
var MSG_CHART_TITLE = 'תרשים הספרים';
// שיתוף השיעור — עמודיו כתמונות, כמו שהם מוצגים
var MSG_SHARE_TITLE = 'שיתוף השיעור';
var MSG_SHARE_PREP = 'מכין את עמודי השיעור…';
var MSG_SHARE_NONE = 'אין עמודים לשיתוף';
var MSG_SHARE_FAIL = 'השיתוף לא הצליח — ';
var MSG_ALT_PAGE = 'העמוד לא נמצא בסריקות';
var MSG_CH_CHABAD = 'החלוקה לפי מנהג חב״ד';

var MSG_NAV_CHART = 'תרשים';

var MSG_NAV_HOME = 'בית';

var MSG_NAV_SHARE = 'שיתוף';
var MSG_NAV_SETTINGS = 'הגדרות';

var MSG_PICK_TITLE = 'בחירת שיעור';

var MSG_PICK_PARASHA_TITLE = 'בחירת פרשה';

var MSG_PICK_SEARCH = 'חיפוש — שם או מספר';

var MSG_PICK_NONE = 'לא נמצא שיעור כזה';

var MSG_PICK_CUR = 'הנוכחי';

var MSG_RAMBAM_OPENING = 'פתיחה';

var MSG_MOREH_CLOSE = 'סגירה';

var MSG_LOAD_FAIL = 'העמודים לא נטענו — נסו לרענן';
var MSG_LOAD_OFF = 'אין רשת, והעמוד עוד לא נשמר במכשיר';

var MSG_LUACH = 'לוח התיקון';

var MSG_NOTES = 'הערות ותיקונים';

// אין שורות לשיעור — טוסט כשסוף השיעור נכנס למסך, ולא עמוד ריק.
var MSG_NO_LUACH_DAY = 'אין תיקונים ביום זה';
var MSG_NO_NOTES_DAY = 'אין הערות ותיקונים ביום זה';
var MSG_NO_LUACH_CH = 'אין תיקונים בפרק זה';
var MSG_NO_NOTES_CH = 'אין הערות ותיקונים בפרק זה';

var MSG_HAKDAMA = 'הקדמת המלקט';

var MSG_PEREK = 'פרק ';

// ── תצורה ──
// טבלה שנכתבת מקומית ואינה ב-PUSH_TABLES — שורותיה אינן עולות לעולם.
var KV_TABLE = 's_settings';
// המפתחות שאינם של משתמש — כל השאר נושא את המייל של בעליו (`<מפתח>@<מייל>`), והמסד פותח אותו לו בלבד.
var SHARED_KEYS = ['last_changed', 'data_era'];

var PUSH_TABLES = [KV_TABLE];

// ── מטא-הטבלאות ──
// שם, מפתח ועמודת התנגשות במקום אחד — שם שנכתב פעמיים מתפצל ביום שאחד האתרים נערך.
var TABLES = [
  { t: KV_TABLE, key: 'key' }
];

// הבחירה בכל שיעור — מפתח אחד, משותף לכל המכשירים.
var KEY_RAMBAM = 'rambam_lesson';

var KEY_TANYA = 'tanya_parasha';
// תניא יומי — הבחירה מספר אחד: היום בשנה רגילה, או 1000 ומעלה — היום בשנה מעוברת.
var KEY_TANYA_DAY = 'tanya_day';
var MSG_TANYA_DAY = 'תניא יומי';
var MSG_YEAR_REG = 'שנה רגילה';
var MSG_YEAR_LEAP = 'שנה מעוברת';
var TY_MONTHS = ['תשרי', 'חשון', 'כסלו', 'טבת', 'שבט', 'אדר', 'אדר א׳', 'אדר ב׳', 'ניסן', 'אייר', 'סיון', 'תמוז', 'אב', 'אלול'];

var KEY_HAYOM = 'hayom_day';

var KEY_CHUMASH = 'chumash_aliyah';
var MSG_SHNAYIM = 'שניים מקרא';

// תחילת כל חומש ברשימת הפרשות — כותרות הקבוצות בבחירת הפרשה.
var TANYA_BOOKS = [['בראשית', 0], ['שמות', 12], ['ויקרא', 23], ['במדבר', 33], ['דברים', 43]];

// מרשם השיעורים, בסדר שבמסך הראשי — screen הוא המסך שהשיעור פותח, ובלעדיו השיעור «בקרוב».
// sp — רוחב השדרה במדף בפיקסלים, לפי מספר העמודים (והשם הארוך מרחיב), ו-sl — השם הקצר שעל השדרה, כשהמלא אינו נכנס; שיעור עם subs פותח בחירה בין חלקיו, ושיעור עם app פותח אפליקציה אחרת — שם החבילה.
var LESSONS = [
  { k: 'siddur', lab: 'סידור', subs: [
    { k: 'siddur-tefilot', lab: 'תפילות', screen: 'bk-sid' },
    { k: 'siddur-kria', lab: 'קריאת התורה', screen: 'bk-sidk' }
  ] },
  { k: 'chumash', lab: 'חומש', subs: [
    { k: 'chumash-yomi', lab: MSG_CHUMASH, screen: 'chumash' },
    { k: 'shnayim-mikra', lab: MSG_SHNAYIM, screen: 'shnayim' }
  ] },
  { k: 'tehillim', lab: 'תהלים', subs: [
    { k: 'tehillim-yomi', lab: 'תהלים יומי', screen: 'bk-thd' },
    { k: 'tehillim-people', lab: 'פרקים אישיים', screen: 'bk-thp' },
    { k: 'tehillim-20', lab: 'פרק כ׳', screen: 'bk-th20' },
    { k: 'tehillim-week', lab: 'תהלים ימי השבוע', screen: 'bk-thw' },
    { k: 'tehillim-rch', lab: 'ראש חודש', screen: 'bk-thr' }
  ] },
  { k: 'tanya', lab: 'תניא', subs: [
    { k: 'tanya-yomi', lab: MSG_TANYA_DAY, screen: 'tanyay' },
    { k: 'tanya-week', lab: MSG_TANYA_WEEK, screen: 'tanya' }
  ] },
  { k: 'rambam', lab: MSG_RAMBAM, subs: [
    { k: 'rambam-mt', lab: MSG_RAMBAM_3, screen: 'rambam' },
    { k: 'rambam-1', lab: 'פרק אחד', screen: 'bk-r1' },
    { k: 'rambam-shm', lab: 'ספר המצוות', screen: 'bk-shm' }
  ] },
  { k: 'hayom-yom', lab: MSG_HAYOM_YOM, screen: 'hayom' },
  { k: 'chassidishe-parsha', lab: 'החסידישע פרשה', screen: 'bk-chassidus' },
  { k: 'shulchan-aruch', lab: 'שולחן ערוך הרב', screen: 'bk-sa' },
  { k: 'ein-yaakov', lab: 'עין יעקב', screen: 'bk-ey' },
  { k: 'tanach', lab: 'תנ״ך', screen: 'bk-tanach' },
  { k: 'mishnayot', lab: 'משניות', screen: 'bk-mishnayot' },
  { k: 'shas', lab: 'ש״ס', subs: [
    { k: 'shas-bavli', lab: 'תלמוד בבלי', screen: 'bk-bavli' },
    { k: 'shas-yerushalmi', lab: 'תלמוד ירושלמי', screen: 'bk-yer' }
  ] },
  { k: 'midrash', lab: 'מדרש', subs: [
    { k: 'midrash-rabba', lab: 'מדרש רבה', screen: 'bk-mrb' },
    { k: 'midrash-tanchuma', lab: 'מדרש תנחומא', screen: 'bk-tnh' },
    { k: 'yalkut-shimoni', lab: 'ילקוט שמעוני', screen: 'bk-yls' }
  ] },
  { k: 'zohar', lab: 'זוהר', subs: [
    { k: 'zohar-main', lab: 'זוהר', screen: 'bk-zohar' },
    { k: 'zohar-tikkunim', lab: 'תיקוני הזוהר', screen: 'bk-tkz' },
    { k: 'zohar-chadash', lab: 'זוהר חדש', screen: 'bk-zhc' }
  ] }
];

// ספרים שנפתחים מ«תרשים הספרים» בלבד — בלי כריכה, בלי שדרה ובלי מקום במדף ובשורות הספרייה.
var CHART_BOOKS = [
  { k: 'tur', lab: 'טור', subs: [
    { k: 'tur-oc', lab: 'אורח חיים', screen: 'bk-turo' },
    { k: 'tur-yd', lab: 'יורה דעה', screen: 'bk-tury' },
    { k: 'tur-eh', lab: 'אבן העזר', screen: 'bk-ture' },
    { k: 'tur-cm', lab: 'חושן משפט', screen: 'bk-turm' }
  ] },
  { k: 'mechaber', lab: 'שולחן ערוך', subs: [
    { k: 'mechaber-oc', lab: 'אורח חיים', screen: 'bk-mco' },
    { k: 'mechaber-yd', lab: 'יורה דעה', screen: 'bk-mcy' },
    { k: 'mechaber-eh', lab: 'אבן העזר', screen: 'bk-mce' },
    { k: 'mechaber-cm', lab: 'חושן משפט', screen: 'bk-mcm' }
  ] },
  { k: 'rif', lab: 'הרי״ף', screen: 'bk-rif' },
  { k: 'rosh', lab: 'הרא״ש', screen: 'bk-rosh' },
  { k: 'sifra', lab: 'ספרא', screen: 'bk-sfa' },
  { k: 'mechilta', lab: 'מכילתא', screen: 'bk-mkl' },
  { k: 'sifre', lab: 'ספרי', screen: 'bk-sifre' },
  { k: 'tosefta', lab: 'תוספתא', screen: 'bk-tsf' },
  { k: 'geonim', lab: 'תשובות הגאונים', screen: 'bk-gny' }
];

// הספרים שבסוף המדף שהם קישורים — app: אפליקציה אחרת מהתצורה, url: אתר, במסגרת בתוך האפליקציה (siteOpen).
var LINKS = [
  { k: 'mafteach', lab: 'מפתח', app: 'app.mafteiach.app' },
  { k: 'igrot', lab: 'אגרות קודש', url: 'https://www.igrot.com/ikf.php' }
];
// אתרים מהשורה התחתונה, באותה מסגרת; geo — האתר רשאי לבקש את המיקום.
var SITES = [{ k: 'zmanim', lab: 'זמנים', url: 'https://zmanim.org.il/', out: true }];
var MSG_NAV_ZMAN = 'זמנים', MSG_NAV_COMP = 'ירושלים';
var MSG_COMP_GEO = 'מאתר את המיקום…', MSG_COMP_GEO_NO = 'כדי להראות את הכיוון נדרש המיקום', MSG_COMP_RETRY = 'ניסיון נוסף', MSG_COMP_ON = 'הפעלת המצפן', MSG_COMP_WAIT = 'קורא את המצפן…';
var MSG_COMP_HERE = 'הפנים לירושלים', MSG_COMP_NONE = 'אין מצפן בטלפון הזה', MSG_COMP_BY = 'לפי המצפן', MSG_SHD_BY = 'לפי הצל', MSG_SHD_NONE = 'אין צל עכשיו', MSG_SHD_DO = 'להניח לאורך הצל', MSG_SHD_HOW = 'להניח את הטלפון שטוח, וראשו לכיוון שהצל נמשך אליו', MSG_SHD_OK = 'מדידה לפי הצל', MSG_SHD_STAY = 'להשאיר את הטלפון במקום, החץ מראה את הכיוון', MSG_SHD_AGAIN = 'מדידה נוספת', MSG_SHD_NIGHT = 'כדי להראות את הכיוון נדרש צל, ביום ובשמש', MSG_COMP_HOW = 'להחזיק את הטלפון שטוח, רחוק ממתכת וממגנט';
var MSG_DND = 'השתקת התראות בזמן לימוד';
var MSG_DND_ON = 'פעיל';
var MSG_DND_OFF = 'כבוי';
var MSG_KEEP = 'מסך דולק בזמן לימוד';
var MSG_SOUND = 'צלילים';
var MSG_ONLY_APP = 'זמין באפליקציה המותקנת';

// ── שניים מקרא ── (ההפטרות — HAFTAROT ב-app/data.js)
var KEY_SHNAYIM = 'shnayim_parasha';
var MSG_HAFTARA = 'הפטרת ';
var MSG_NO_HAFTARA = 'ההפטרה אינה בסריקה';
var MSG_MINHAG_OPEN = 'פתיחת מנהגי חב״ד בהפטרות';
var MSG_MINHAG_TITLE = 'מנהגי חב״ד בהפטרות';
var MSG_SPECIAL_OPEN = 'פתיחת הפטרות מיוחדות';
var MSG_SPECIAL_TITLE = 'הפטרות מיוחדות';

// ── מפת השיעורים ──
var PARSHIOT = ['בראשית', 'נח', 'לך לך', 'וירא', 'חיי שרה', 'תולדות', 'ויצא', 'וישלח', 'וישב', 'מקץ', 'ויגש', 'ויחי',
  'שמות', 'וארא', 'בא', 'בשלח', 'יתרו', 'משפטים', 'תרומה', 'תצוה', 'כי תשא', 'ויקהל', 'פקודי',
  'ויקרא', 'צו', 'שמיני', 'תזריע', 'מצורע', 'אחרי מות', 'קדושים', 'אמור', 'בהר', 'בחוקותי',
  'במדבר', 'נשא', 'בהעלותך', 'שלח', 'קרח', 'חוקת', 'בלק', 'פינחס', 'מטות', 'מסעי',
  'דברים', 'ואתחנן', 'עקב', 'ראה', 'שופטים', 'כי תצא', 'כי תבוא', 'נצבים', 'וילך', 'האזינו', 'וזאת הברכה'];

// ── היום יום ──
// הספר שנה אחת, מי״ט כסלו תש״ג עד י״ח כסלו תש״ד — יום לכל רשומה, בסדר הספר; החודשים בסדר הזה, [חודש, מיום, עד יום].
// הבחירה שומרת את מקום היום בספר, והבורר מסדר מתשרי עד אלול.
var HY_MONTHS = [['kislev', 19, 29], ['tevet', 1, 29], ['shevat', 1, 30], ['adar1', 1, 30], ['adar2', 1, 29], ['nisan', 1, 30],
  ['iyar', 1, 29], ['sivan', 1, 30], ['tamuz', 1, 29], ['av', 1, 30], ['elul', 1, 29], ['tishri', 1, 30], ['heshvan', 1, 29], ['kislev', 1, 18]];

var HY_NAMES = { tishri: 'תשרי', heshvan: 'חשון', kislev: 'כסלו', tevet: 'טבת', shevat: 'שבט', adar1: 'אדר א', adar2: 'אדר ב',
  nisan: 'ניסן', iyar: 'אייר', sivan: 'סיון', tamuz: 'תמוז', av: 'מנחם אב', elul: 'אלול' };

// רוחב כל עמוד סרוק; הגבהים — SCAN ב-app/data.js.
var SCAN_W = 1600;

// רמב״ם — מאגר משנה תורה: laam1–laam14, hkd ו-mzv (רמב״ם לעם), mrh ו-mrs (מורי השיעור) ו-vil1–vil12 (דפוס וילנא), הספרים השלמים, עמוד לכל קובץ.
// RAMBAM_VOLS — תיקיות רמב״ם לעם לפי המספר שבמפה (RAMBAM_MAP ב-app/data.js).
var RAMBAM_VOLS = ["hkd","mzv","laam1","laam2","laam3","laam4","laam5","laam6","laam7","laam8","laam9","laam10","laam11","laam12","laam13","laam14"];

// ── תהלים — פרקים אישיים ──
var KEY_TH_PEOPLE = 'tehillim_people';
// העמוד האחרון בכל לימוד — לכל משתמש, ומסתנכרן בין המכשירים שלו, כמו הבחירה.
var KEY_LAST_PAGE = 'last_page';
// הלימודים שנפתחו, מהאחרון — ל«נפתחו לאחרונה», לכל משתמש ומסתנכרן בין המכשירים שלו
var KEY_LAST_LESSON = 'last_lesson';
// הבית והספריה (app/screens/lib.js)
var MSG_HOME_CONT = 'נפתחו לאחרונה', MSG_HOME_TODAY = 'שיעורים יומיים', MSG_HOME_WEEK = 'פרשת השבוע',
  MSG_HOME_PAGE = 'עמוד ', MSG_HOME_MORE = 'אפשרויות', MSG_HOME_RM = 'הסרה מהרשימה', MSG_HOME_ACC = 'החשבון וההגדרות',
  MSG_YECHI = 'יחי אדוננו מורנו ורבינו מלך המשיח לעולם ועד';
var MSG_LIB = 'ספריה', MSG_COLS = 'אוספים', MSG_FIND = 'חיפוש', MSG_FIND_PH = 'שם של ספר', MSG_FIND_NONE = 'אין ספר התואם את החיפוש', MSG_SERIES = 'סדרה', MSG_PARTS = 'חלקים', MSG_BACK = 'חזרה', MSG_BOOKS_N = 'ספרים';
// סדר הספרים בספריה — כפי שנקבע ביד
var LIB_ORDER = ['chumash', 'tehillim', 'tanya', 'rambam', 'siddur', 'hayom-yom', 'chassidishe-parsha', 'tanach', 'mishnayot', 'midrash', 'zohar', 'shas', 'ein-yaakov', 'shulchan-aruch', 'igrot', 'mafteach'];
// הצבע הממוצע של כל כריכה — השורות הצפות והגיליונות, והרקע שמאחורי התמונה עד שהיא מצוירת
var COVER_TINT = { chumash: [62, 26, 32], tehillim: [52, 62, 76], tanya: [36, 98, 122], rambam: [55, 53, 51], 'hayom-yom': [59, 31, 40], 'chassidishe-parsha': [29, 16, 14], 'shulchan-aruch': [29, 15, 10],
  'ein-yaakov': [89, 69, 42], tanach: [67, 46, 31], mishnayot: [67, 47, 32], shas: [90, 69, 64], midrash: [76, 55, 37], zohar: [63, 45, 29], siddur: [40, 40, 40], igrot: [46, 18, 16], mafteach: [61, 22, 22] };
// קפל השדרה בכריכה — אחוז מהרוחב; בכריכות שהקפל נבלע בצבען (כהות, או פס בצד) הוא צר, כדי שהעיטור ייראה במרכז
var COVER_HINGE = { rambam: 2, 'hayom-yom': 2, 'chassidishe-parsha': 2, tanach: 2, zohar: 2, 'ein-yaakov': 2, 'shulchan-aruch': 2, igrot: 3, mafteach: 3 };
// בלי ספר — החום של האפליקציה (--brand-fill)
var TINT_APP = [123, 47, 59];
// האוספים — המפתחות של LESSONS ו-LINKS
var HOME_ROWS = [
  ['תורה ותפילה', ['siddur', 'tehillim', 'chumash', 'tanach']],
  ['תורה שבעל פה', ['midrash', 'zohar', 'mishnayot', 'shas', 'ein-yaakov', 'rambam', 'shulchan-aruch']],
  ['חסידות', ['tanya', 'chassidishe-parsha', 'hayom-yom', 'igrot', 'mafteach']]
];
var MSG_TH_ALL = 'כל הפרקים';
var MSG_TH_PEOPLE_TITLE = 'פרקים אישיים';
var MSG_TH_PEOPLE_OPEN = 'עריכת הפרקים האישיים';
var MSG_TH_PEOPLE_ADD = '+ הוספת פרק';
var MSG_TH_KIND = 'איזה פרק להוסיף?';
var MSG_TH_KIND_FIX = 'פרק קבוע';
var MSG_TH_KIND_BD = 'יום הולדת';
var MSG_TH_FIX_NAME = 'שם (רשות)';
var MSG_TH_FIX_PH = 'למשל כג';
var MSG_TH_FIX_BAD = 'מספר הפרק — באותיות, מא׳ עד ק״נ';
var MSG_TH_PICK = 'בחירת פרק';
var MSG_SHM_NONE = 'ביום זה — נוסח התפילה וסדרה, ואין בו מצוה בספר המצוות.';
var MSG_TH_PEOPLE_NAME = 'שם';
var MSG_TH_PEOPLE_DATE = 'תאריך לידה';
var MSG_TH_DAY = 'יום';
var MSG_TH_MONTH = 'חודש';
var MSG_TH_YEAR = 'שנה';
var MSG_RCH = 'ראש חודש ';
var MSG_RCH_V1 = 'פסוק ';
var MSG_RCH_VN = 'פסוקים ';
var MSG_RCH_OF = 'חודש {k} מתוך {m} בשנה — מיום ההולדת';
var MSG_RCH_NONE = 'אין עדיין ימי הולדת בפרקים האישיים — «עריכת הפרקים האישיים» בתחתית הבורר שבראש המסך.';
var MSG_TH_PEOPLE_NONE = 'עוד לא הוגדרו פרקים אישיים — «עריכת הפרקים האישיים» בתחתית הבורר שבראש המסך.';
var MSG_TH_PEOPLE_DEL = 'הסרה';
var MSG_TH_PEOPLE_SAVE = 'שמירה';

// החומש N בתורה תמימה — התיקייה ttN.
function ttDir(v) { return 'tt' + v; }

export { MSG_COMP_BY, MSG_SHD_BY, MSG_SHD_NONE, MSG_SHD_DO, MSG_SHD_HOW, MSG_SHD_OK, MSG_SHD_STAY, MSG_SHD_AGAIN, MSG_SHD_NIGHT, SITES, MSG_NAV_ZMAN, MSG_NAV_COMP, MSG_COMP_GEO, MSG_COMP_GEO_NO, MSG_COMP_RETRY, MSG_COMP_ON, MSG_COMP_WAIT, MSG_COMP_HERE, MSG_COMP_NONE, MSG_COMP_HOW, SHARED_KEYS, MSG_LOAD_OFF, KEY_LAST_LESSON, MSG_HOME_CONT, MSG_HOME_TODAY, MSG_HOME_WEEK, MSG_HOME_PAGE, MSG_HOME_MORE, MSG_HOME_RM, MSG_HOME_ACC, MSG_YECHI, MSG_LIB, MSG_COLS, MSG_FIND, MSG_FIND_PH, MSG_FIND_NONE, MSG_SERIES, MSG_PARTS, MSG_BACK, MSG_BOOKS_N, LIB_ORDER, COVER_TINT, COVER_HINGE, TINT_APP, HOME_ROWS, MSG_RCH, MSG_RCH_V1, MSG_RCH_VN, MSG_RCH_OF, MSG_RCH_NONE, KEY_LAST_PAGE, MSG_TH_ALL, MSG_SHM_NONE, MSG_TH_KIND, MSG_TH_KIND_FIX, MSG_TH_KIND_BD, MSG_TH_FIX_NAME, MSG_TH_FIX_PH, MSG_TH_FIX_BAD, MSG_TH_PICK, KEY_TH_PEOPLE, MSG_TH_PEOPLE_TITLE, MSG_TH_PEOPLE_OPEN, MSG_TH_PEOPLE_ADD, MSG_TH_PEOPLE_NAME, MSG_TH_PEOPLE_DATE, MSG_TH_DAY, MSG_TH_MONTH, MSG_TH_YEAR, MSG_TH_PEOPLE_NONE, MSG_TH_PEOPLE_DEL, MSG_TH_PEOPLE_SAVE, SBT_URL, MSG_SBT_TITLE, MSG_SBT_OPEN, ttDir, LINKS, MSG_DND, MSG_DND_OFF, MSG_DND_ON, MSG_KEEP, MSG_SOUND, MSG_ONLY_APP, MSG_NO_LUACH_DAY, MSG_NO_NOTES_DAY, MSG_NO_LUACH_CH, MSG_NO_NOTES_CH, KEY_TANYA_DAY, MSG_TANYA_DAY, MSG_YEAR_LEAP, MSG_YEAR_REG, TY_MONTHS, MSG_ALT_PAGE, MSG_BOOKS_TITLE, MSG_CHART_TITLE, MSG_SHARE_FAIL, MSG_SHARE_NONE, MSG_SHARE_PREP, MSG_SHARE_TITLE, KEY_SHNAYIM, MSG_HAFTARA, MSG_MINHAG_OPEN, MSG_MINHAG_TITLE, MSG_NO_HAFTARA, MSG_SHNAYIM, MSG_SPECIAL_OPEN, MSG_SPECIAL_TITLE, ALIYOT, CH_URL, MSG_CH_CHABAD, KEY_CHUMASH, MSG_CHUMASH, MSG_NEXT_ALIYAH, MSG_PICK_ALIYAH_TITLE, MSG_PREV_ALIYAH, HY_MONTHS, HY_NAMES, HY_URL, MSG_HAYOM_YOM, MSG_NEXT_DAY, MSG_PICK_DAY_TITLE, MSG_PREV_DAY, KEY_HAYOM, KEY_RAMBAM, KEY_TANYA, KV_TABLE, MSG_HAKDAMA, MSG_NAV_CHART, MSG_NAV_SHARE, MSG_NAV_HOME, MSG_NAV_SETTINGS, MSG_LOAD_FAIL, MSG_LUACH, MSG_MOREH, MSG_MOREH_CLOSE, MSG_MOREH_OPEN, MSG_NEXT_LESSON, MSG_NEXT_PARASHA, MSG_PREV_LESSON, MSG_PREV_PARASHA, MSG_NOTES, MSG_PEREK, MSG_PICK_CUR, MSG_PICK_NONE, MSG_PICK_PARASHA_TITLE, MSG_PICK_SEARCH, MSG_PICK_TITLE, MSG_RAMBAM, MSG_RAMBAM_3, MSG_RAMBAM_OPENING, MSG_SOON, MSG_TANYA_WEEK, MSG_VIL_TITLE, MSG_VIL_OPEN, PARSHIOT, PUSH_TABLES, MT_URL, RAMBAM_VOLS, SCAN_W, SUPABASE_ANON_KEY, SUPABASE_URL, LESSONS, CHART_BOOKS, TABLES, TANYA_BOOKS, TANYA_URL };
