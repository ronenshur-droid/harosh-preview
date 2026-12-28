// תוכן ברירת המחדל של האתר (נלקח מהתפריט המקורי). מנהלת האתר יכולה לשנות הכל מלוח הניהול.
// Default site content, transcribed from the original menu image. Prices in ₪.
window.SITE_DATA = {
  version: 1,
  settings: {
    previewMode: true,
    name: "מטעמי הרוש",
    slogan: "אוכל טוב באהבה",
    tagline: "קייטרינג חלבי עשיר",
    kashrut: "כשרות בד\"ץ מהדרין · ירקות חסלט",
    owner: "מוריה הרוש",
    phoneDisplay: "052-5467222",
    whatsapp: "972525467222",
    instagram: "moriya__harosh",
    email: "moriya2909@gmail.com",
    pickupAddress: "קריית אתא (הכתובת המדויקת תישלח בוואטסאפ עם אישור ההזמנה)",
    city: "קריית אתא",
    about: "מטעמי הרוש הוא מטבח ביתי של מוריה הרוש. כל מגש, סלט ופשטידה מוכנים בבית, בעבודת יד ומחומרי גלם טריים, בדיוק כמו שמכינים לאורחים שאוהבים. קייטרינג חלבי עשיר לאירועים, לשבתות, לבריתות, לימי הולדת ולכל שמחה.",
    heroTitle: "אוכל ביתי, טרי ועשוי באהבה",
    heroText: "מגשי אירוח, סלטים, פסטות ופשטידות בהכנה ביתית. מזמינים באתר, אוספים או מקבלים משלוח.",
    heroImage: "img/photos/hero.webp",
    minLeadHours: 24,
    hours: [
      { day: "ראשון", open: "08:00", close: "20:00", closed: false },
      { day: "שני", open: "08:00", close: "20:00", closed: false },
      { day: "שלישי", open: "08:00", close: "20:00", closed: false },
      { day: "רביעי", open: "08:00", close: "20:00", closed: false },
      { day: "חמישי", open: "08:00", close: "20:00", closed: false },
      { day: "שישי", open: "", close: "", closed: true },
      { day: "שבת", open: "", close: "", closed: true }
    ],
    fulfillment: { pickup: true, delivery: true },
    // ערי משלוח: מחיפה צפונה ועד טבריה. fee: null = מחיר המשלוח בתיאום (מוריה ממלאת מחירים בלוח הניהול)
    deliveryOnlyListed: true,
    deliveryAreas: [
      { city: "חיפה", fee: null, min: null, freeFrom: null },
      { city: "נשר", fee: null, min: null, freeFrom: null },
      { city: "קריית אתא", fee: null, min: null, freeFrom: null },
      { city: "קריית ביאליק", fee: null, min: null, freeFrom: null },
      { city: "קריית מוצקין", fee: null, min: null, freeFrom: null },
      { city: "קריית ים", fee: null, min: null, freeFrom: null },
      { city: "כפר ביאליק", fee: null, min: null, freeFrom: null },
      { city: "רכסים", fee: null, min: null, freeFrom: null },
      { city: "כפר חסידים", fee: null, min: null, freeFrom: null },
      { city: "שפרעם", fee: null, min: null, freeFrom: null },
      { city: "עכו", fee: null, min: null, freeFrom: null },
      { city: "כרמיאל", fee: null, min: null, freeFrom: null },
      { city: "נצרת", fee: null, min: null, freeFrom: null },
      { city: "נוף הגליל", fee: null, min: null, freeFrom: null },
      { city: "כפר כנא", fee: null, min: null, freeFrom: null },
      { city: "טבריה", fee: null, min: null, freeFrom: null }
    ],
    // מקדמה: אחוז מהסכום שמשלמים מראש כדי לאשר את ההזמנה. היתרה משולמת באיסוף / במשלוח.
    deposit: { enabled: true, percent: 40, bitPhone: "052-5467222", note: "ההזמנה נכנסת להכנה רק אחרי קבלת המקדמה ב-Bit." },
    payments: {
      onPickup: { enabled: true, label: "תשלום באיסוף / במשלוח (מזומן או Bit)" },
      bit: { enabled: true, link: "", label: "Bit" },
      paybox: { enabled: false, link: "", label: "PayBox" },
      card: { enabled: false, label: "כרטיס אשראי" }
    },
    gallery: [
      "img/photos/g1.webp","img/photos/g2.webp","img/photos/g3.webp","img/photos/g4.webp","img/photos/g5.webp",
      "img/photos/g6.webp","img/photos/g7.webp","img/photos/g8.webp","img/photos/g9.webp","img/photos/g10.webp",
      "img/photos/g11.webp","img/photos/g12.webp","img/photos/g13.webp","img/photos/g14.webp","img/photos/g15.webp",
      "img/photos/g16.webp","img/photos/g17.webp","img/photos/g18.webp","img/photos/g19.webp","img/photos/g20.webp",
      "img/photos/g21.webp","img/photos/g22.webp","img/photos/g23.webp","img/photos/g24.webp","img/photos/g25.webp","img/photos/g26.webp"
    ]
  },

  // הקטגוריות מהבקשה. קטגוריה בלי מנות זמינות לא מוצגת לגולשים.
  categories: [
    { id: "platters", name: "מגשי אירוח", icon: "🧺", image: "img/photos/pretzel-sm.webp" },
    { id: "salads", name: "סלטים", icon: "🥗", image: "img/menu/salad-greek.jpg", fallback: "img/menu/salad-bowl.jpg" },
    { id: "pasta", name: "פסטות", icon: "🍝", image: "img/menu/pasta.jpg", fallback: "img/menu/pasta.jpg" },
    { id: "quiches", name: "פשטידות", icon: "🥧", image: "img/menu/quiche.jpg", fallback: "img/menu/quiche.jpg" },
    { id: "sides", name: "תוספות", icon: "🥖", image: "img/photos/bread-sm.webp" },
    { id: "starters", name: "מנות פתיחה", icon: "🍽️", image: "" },
    { id: "mains", name: "מנות עיקריות", icon: "🍲", image: "" },
    { id: "meat", name: "מנות בשריות", icon: "🍖", image: "" },
    { id: "dairy", name: "מנות חלביות", icon: "🧀", image: "" },
    { id: "desserts", name: "קינוחים", icon: "🍰", image: "" },
    { id: "special", name: "מנות מיוחדות", icon: "⭐", image: "" }
  ],

  // tags: "fish" = מכיל דגים (לפי רשימת הרכיבים בתפריט), "kids" = מתאים לילדים (כך כתוב בתפריט)
  items: [
    // ---------- מגשי אירוח ----------
    { id: "fricassee", cat: "platters", name: "פריקסה", desc: "פריקסה טוניסאי עם טונה, לימון כבוש, תפוח אדמה ומלפפון חמוץ.", price: 220, unit: "10 יח' במגש", tags: ["fish"], photos: ["img/photos/fricassee.webp", "img/photos/fricassee2.webp"], options: [], available: true, featured: true },
    { id: "tortillas", cat: "platters", name: "מגש טורטיות", desc: "מגש טורטיות ממולאות.", price: 160, unit: "20 יח' במגש", tags: [], photos: ["img/photos/tortillas.webp", "img/photos/tortillas2.webp"], options: [], available: true, featured: true },
    { id: "focaccia", cat: "platters", name: "מגש פוקצ'צה", desc: "מגש פוקצ'צות.", price: 110, unit: "12 יח' במגש", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "pretzel", cat: "platters", name: "מגש כריכוני פרעצל", desc: "כריכוני פרעצל במגוון סוגים לבחירה.", price: 160, unit: "12 יח' במגש", tags: [], photos: ["img/photos/pretzel.webp", "img/photos/pretzel2.webp"],
      options: [{ name: "סוג הכריכונים", type: "single", required: true, choices: [
        { label: "איטלקי: גבינה צהובה, פסטו ועגבנייה", extra: 0 },
        { label: "יווני: בולגרית, ממרח טפנד זיתים שחורים ומלפפון", extra: 0 },
        { label: "חביתה: חביתה, גבינת שמנת, עגבנייה וחסה", extra: 0 },
        { label: "סלמון: סלמון, גבינת שמנת ועגבנייה", extra: 20 }
      ] }], available: true, featured: true },
    { id: "pizzetas", cat: "platters", name: "מגש פיצויות", desc: "מגש פיצויות.", price: 160, unit: "12 יח' במגש", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "miniquiche", cat: "platters", name: "מיני קיש", badge: "חדש!", desc: "מיני קישים במגוון טעמים: פטריות, בטטה ופלפלים קלויים.", price: 180, unit: "24 יח' במגש", tags: [], photos: ["img/photos/miniquiche.webp", "img/photos/miniquiche2.webp"], options: [], available: true, featured: true },

    // ---------- סלטים ----------
    { id: "salad-antipasti", cat: "salads", name: "סלט אנטיפסטי", desc: "חסה, עגבנייה, מלפפון, פלפלים, חצילים ובטטה קלויים בתנור. מעוטר בגבינה בולגרית.", price: 110, unit: "", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "salad-pasta", cat: "salads", name: "סלט פסטה", desc: "חסה, עגבנייה, מלפפון ובצל סגול, מוקפץ עם פטריות, פסטו, פסטה פנה וגבינה בולגרית.", price: 110, unit: "", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "salad-greek", cat: "salads", name: "סלט יווני", desc: "חסה, עגבנייה, מלפפון, גזר, גבינה בולגרית מעודנת וזיתים שחורים.", price: 110, unit: "", tags: [], photos: ["img/photos/greek.webp"], options: [], available: true, featured: true },
    { id: "salad-shuk", cat: "salads", name: "סלט שוק", desc: "חסה, עגבנייה, מלפפון, גזר, בצל סגול וזיתים שחורים.", price: 100, unit: "", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "salad-nicoise", cat: "salads", name: "סלט ניסואז", desc: "חסה, עגבנייה, מלפפון, גזר, טונה, תירס, ביצה קשה וזיתים שחורים.", price: 110, unit: "", tags: ["fish"], photos: [], options: [], available: true, featured: false },
    { id: "salad-tabbouleh", cat: "salads", name: "סלט טאבולה", desc: "סלט טאבולה טרי.", price: 90, unit: "", tags: [], photos: ["img/photos/tabbouleh.webp"], options: [], available: true, featured: false, badge: "חדש!" },
    { id: "sally-pickles", cat: "salads", name: "החמוצים של סאלי", desc: "חמוצים מרוקאים אותנטיים: שומר, קולורבי, גזר, גמבה, סלרי והמון לימון.", price: 110, unit: "", tags: [], photos: [], options: [], available: true, featured: false },

    // ---------- פסטות ----------
    { id: "potato-sweet", cat: "pasta", name: "תפו\"א ובטטה", desc: "קוביות תפוח אדמה אפוי ובטטה אפויה ברוטב לבחירה.", price: 105, unit: "", tags: [], photos: [],
      options: [{ name: "רוטב", type: "single", required: true, choices: [{ label: "רוטב אלפרדו", extra: 0 }, { label: "שמנת פטריות", extra: 0 }] }], available: true, featured: false },
    { id: "penne-alfredo", cat: "pasta", name: "פסטה פנה אלפרדו", desc: "פסטה פנה ברוטב שמנת ועגבניות.", price: 105, unit: "", tags: [], photos: [], options: [], available: true, featured: true },
    { id: "penne-mushroom", cat: "pasta", name: "פסטה פנה שמנת פטריות", desc: "פסטה פנה ברוטב שמנת פטריות.", price: 105, unit: "", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "kids-pasta", cat: "pasta", name: "פסטה של ילדים", desc: "פסטה פנה ברוטב אדום שילדים אוהבים.", price: 100, unit: "", tags: ["kids"], photos: [], options: [], available: true, featured: false },
    { id: "ravioli-cheese", cat: "pasta", name: "רביולי גבינות", desc: "רביולי גבינות ברוטב לבחירה.", price: 150, unit: "", tags: [], photos: [],
      options: [{ name: "רוטב", type: "single", required: true, choices: [{ label: "שמנת פטריות", extra: 0 }, { label: "שמנת פסטו", extra: 0 }, { label: "שמנת בטטה", extra: 0 }] }], available: true, featured: false },
    { id: "ravioli-sweet", cat: "pasta", name: "רביולי בטטה", desc: "רביולי בטטה ברוטב לבחירה.", price: 150, unit: "", tags: [], photos: [],
      options: [{ name: "רוטב", type: "single", required: true, choices: [{ label: "שמנת פטריות", extra: 0 }, { label: "שמנת פסטו", extra: 0 }, { label: "שמנת בטטה", extra: 0 }] }], available: true, featured: false },

    // ---------- פשטידות (בתפריט אין מחיר: הזמנה בבירור מחיר) ----------
    { id: "cheese-quiche", cat: "quiches", name: "פשטידת גבינות", desc: "פשטידת גבינות במבחר טעמים.", price: null, unit: "", tags: [], photos: [],
      options: [{ name: "טעם", type: "single", required: true, choices: [
        { label: "גבינות, פטריות ובצל מקורמל", extra: 0 }, { label: "גבינות ובטטה", extra: 0 }, { label: "גבינות ותירס", extra: 0 }, { label: "גבינות ופסטה", extra: 0 }] }], available: true, featured: false },

    // ---------- תוספות ----------
    { id: "sourdough", cat: "sides", name: "לחם מחמצת", desc: "לחם מחמצת במגוון טעמים.", price: 30, unit: "ליחידה", tags: [], photos: ["img/photos/bread.webp", "img/photos/bread2.webp"], options: [], available: true, featured: true },
    { id: "dips-jar", cat: "sides", name: "צנצנת מטבלים", desc: "צנצנת מטבלים משתנים, להניח ליד הלחם.", price: 20, unit: "", tags: [], photos: [], options: [], available: true, featured: false },
    { id: "cream-bowl", cat: "sides", name: "קערת שמנת", desc: "קערת שמנת פסטו או שמנת שום שמיר.", price: 50, unit: "", tags: [], photos: [],
      options: [{ name: "סוג", type: "single", required: true, choices: [{ label: "שמנת פסטו", extra: 0 }, { label: "שמנת שום שמיר", extra: 0 }] }], available: true, featured: false },
    { id: "whole-salmon", cat: "sides", name: "דג סלמון שלם", desc: "דג סלמון שלם אפוי.", price: 250, unit: "", tags: ["fish"], photos: ["img/photos/salmon.webp"], options: [], available: true, featured: true, badge: "חדש!" },
    { id: "fish-platter", cat: "sides", name: "פלטת דגים", desc: "דגים מעושנים, משתנה בהתאם למלאי הקיים: דג מקרל, סלמון, הרינג אדום, הרינג לבן, טונה מטובלת ולימון.", price: 280, unit: "", tags: ["fish"], photos: [], options: [], available: true, featured: false },
    { id: "cheese-platter", cat: "sides", name: "פלטת גבינות עשירה", desc: "גבינת עיזים, גבינה צהובה, מוצרלה, גאודה, צ'דר, עגבניות שרי וזיתים.", price: 220, unit: "", tags: [], photos: ["img/photos/cheese.webp"], options: [], available: true, featured: true },
    { id: "veg-platter", cat: "sides", name: "פלטת ירקות טריים", desc: "מלפפון, גמבה, עגבניות שרי, גזר ותירס גמדי.", price: 70, unit: "", tags: [], photos: ["img/photos/vegplatter.webp", "img/photos/vegplatter2.webp"], options: [], available: true, featured: true },
    { id: "antipasti-platter", cat: "sides", name: "פלטת אנטיפסטי", desc: "ירקות קלויים בתנור: עגבניות שרי, בצל סגול, גמבה, בטטה, חציל, פישוא ופטריות.", price: 100, unit: "", tags: [], photos: ["img/photos/antipasti.webp", "img/photos/antipasti2.webp"], options: [], available: true, featured: false }
  ]
};
