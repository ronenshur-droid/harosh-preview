// הגדרות חיבור לשירותים חיצוניים. כל עוד השדות ריקים האתר עובד במצב "בסיסי":
// התפריט נטען מהקובץ site-data.js וההזמנות נשלחות בוואטסאפ ממכשיר הלקוח.
// Fill these in after following SETUP.md. Both values are public by design (Supabase anon key).
window.APP_CONFIG = {
  supabaseUrl: "",       // e.g. https://abcd1234.supabase.co
  supabaseAnonKey: "",   // Project Settings → API → anon public key
  siteUrl: ""            // e.g. https://www.harosh-food.co.il  (for SEO / share links)
};
