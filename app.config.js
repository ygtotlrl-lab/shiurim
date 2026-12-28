// app.config.js — תצורת האפליקציה
self.APP = Object.freeze({
  // ממנו נגזרים ה-scope, קידומת המטמון ושם הפרויקט באנדרואיד
  id: 'shiurim',
  name: 'שיעורים',
  shortName: 'שיעורים',
  description: 'שיעורים יומיים — רמב״ם שלושה פרקים ופרק תניא, מתוך הדפוס.',
  prefix: 's_',
  colors: { theme: '#7B2F3B', background: '#F7ECEE' },
  // הכיוון במסך ההתקנה — «any»: הטלפון מסתובב, והקריאה גם לרוחב; בלי השדה — לאורך
  orientation: 'any',
  // דף האופליין של ה-service worker — הכהה לפי אסימוני הערכה הכהה של האפליקציה
  offline: { light: { bg: '#F7ECEE', ink: '#2A1A1D' }, dark: { bg: '#1E1215', ink: '#F0E4E6' } },
  // מפתח anon ציבורי ולא מפתח שירות — ההרשאות נאכפות במסד.
  supabase: {
    url: 'https://zrftjkghhjhqzopvdzou.supabase.co',
    // האזור של המסד — פונקציות Edge נקראות בו (fnUrl)
    region: 'eu-central-1',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyZnRqa2doaGpocXpvcHZkem91Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzMDc4MzQsImV4cCI6MjEwMDg4MzgzNH0.DWcW3o4Y9Is3jGx1frHkrUz7cc045aH1m1uKsrwRhIA'
  },
  // הכניסה — חובה, בחשבון Google מתוך רשימת המשתמשים (core/gauth.js); דרכים: google · password
  auth: { required: true, ways: ['google'] },
  android: {
    package: 'com.shiurim.app',
    // ממנה נגזר המקור היחיד שגשר השיתוף מקבל
    url: 'https://ygtotlrl-lab.github.io/shiurim/',
    // משפט שלם ולא שם בלבד — הפועל מתאים למין השם
    offlineLine: 'השיעורים לא הצליחו להתחבר.',
    // לעולם אינו יורד — בלי קידום המכשיר המותקן אינו מקבל את ה-APK החדש.
    versionCode: 70,
    versionName: '5.6',
    launcherBg: { kind: 'solid', color: '#7B2F3B' },
    // אפליקציות אחרות שקישור intent: רשאי לפתוח — שם ⟵ חבילה; ריק — המעטפת אינה פותחת אף אחת
    // כפתור «יציאה» שהמעטפת קולטת וסוגרת בו את האפליקציה
    exit: false,
    // ההתראות — FCM במעטפת; google-services.json שב-android/app — של האפליקציה הזו בלבד
    push: true,
    // הכניסה עם Google במעטפת — לקוח ה-Web של פרויקט Google (הקהל של אסימון הזהות); ריק — אין כניסה עם Google
    google: '372489570486-r5cnpqfurpqdlutl0qiq176f1s7anodb.apps.googleusercontent.com',
    // «השתקה בזמן לימוד» — «נא לא להפריע» כשהאפליקציה בחזית, במתג שבמסך הראשי
    dnd: true,
    // אתרים שנפתחים בחלון בתוך האפליקציה — מתחם ⟵ כותרת; בלי השדה — כל אתר אחר נמסר לטלפון
    sites: { 'zmanim.org.il': 'זמנים' },
    // מסך מלא — בלי שורת המצב, כשהלימוד הוא העיקר; בלעדיו — שורת המצב גלויה
    immersive: true,
    // גשר השיתוף (FileProvider ו-androidx) וגשר ההדפסה — בכל האפליקציות, אחידים
    share: { chooser: 'שיתוף השיעור', print: true }
  },
  // sign-apk.sh מסרב לחתום בכל מפתח אחר
  signSha256: 'A5:47:D5:54:74:6E:90:6D:AB:19:41:22:18:DE:65:0B:F0:59:AE:06:45:B5:AD:2C:BD:1F:F2:5A:AF:C4:37:44',
  icon: {
    // svg הוא מאסטר גיאומטרי שנקרא ונצבע, ו-master רסטרי הוא ציור שהוקטן — ותואם את סיומת המאסטר.
    art: 'svg',
    master: 'design/icon-master.svg',
    // ריקים ולא נשמטים — המאסטר הגיאומטרי נושא בעצמו את הרקע, הדיו ותיבת הסמל; שדה חסר נקרא לא נשאל.
    ink: null,
    bg: null,
    mark: null,
    bgKey: null,
    keyTol: null,
  }
});
