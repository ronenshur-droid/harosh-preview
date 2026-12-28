// Data layer shared by the shop (index.html) and the dashboard (admin.html).
// Two modes:
//   "cloud": Supabase is configured in config.js → menu, photos and orders live in the database.
//   "local": nothing configured → menu comes from site-data.js (+ edits saved in this browser),
//            orders are sent by WhatsApp only.
(function () {
  const C = window.APP_CONFIG || {};
  const cloud = !!(C.supabaseUrl && C.supabaseAnonKey);
  const LOCAL_KEY = "harosh_site_override_v1";
  const LOCAL_ORDERS = "harosh_local_orders_v1";
  let sb = null;

  async function client() {
    if (!cloud) return null;
    if (!sb) {
      const mod = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
      sb = mod.createClient(C.supabaseUrl, C.supabaseAnonKey);
    }
    return sb;
  }

  const clone = (o) => JSON.parse(JSON.stringify(o));

  // Merge saved content over the defaults so new default fields still appear.
  function merge(base, over) {
    if (!over) return clone(base);
    const out = clone(base);
    out.settings = Object.assign({}, base.settings, over.settings || {});
    if (over.categories) out.categories = over.categories;
    if (over.items) out.items = over.items;
    if (over.photoHashes) out.photoHashes = over.photoHashes;
    return out;
  }

  async function load() {
    if (cloud) {
      try {
        const s = await client();
        const { data, error } = await s.from("site").select("content").eq("id", 1).maybeSingle();
        if (error) throw error;
        if (data && data.content && data.content.items) return merge(window.SITE_DATA, data.content);
      } catch (e) { console.warn("Cloud load failed, using built-in menu", e); }
      return clone(window.SITE_DATA);
    }
    let over = null;
    try { over = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null"); } catch (e) {}
    return merge(window.SITE_DATA, over);
  }

  async function save(content) {
    if (cloud) {
      const s = await client();
      const { error } = await s.from("site").upsert({ id: 1, content, updated_at: new Date().toISOString() });
      if (error) throw error;
      return;
    }
    localStorage.setItem(LOCAL_KEY, JSON.stringify(content));
  }

  // First login after connecting the server: copy the built-in menu into the database once.
  async function ensureSeeded(content) {
    if (!cloud) return;
    const s = await client();
    const { data } = await s.from("site").select("id").eq("id", 1).maybeSingle();
    if (!data) await save({ settings: content.settings, categories: content.categories, items: content.items, photoHashes: {} });
  }

  function resetLocal() { localStorage.removeItem(LOCAL_KEY); }

  // ---------- auth (cloud only) ----------
  async function signIn(email, password) {
    const s = await client();
    const { error } = await s.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const { data } = await s.rpc("is_admin");
    if (!data) { await s.auth.signOut(); throw new Error("למשתמש הזה אין הרשאת ניהול"); }
  }
  async function signOut() { if (cloud) await (await client()).auth.signOut(); }
  async function session() {
    if (!cloud) return null;
    const s = await client();
    const { data } = await s.auth.getSession();
    if (!data.session) return null;
    const r = await s.rpc("is_admin");
    return r.data ? data.session : null;
  }

  // ---------- photos ----------
  async function uploadImage(blob, name) {
    if (!cloud) {
      return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    }
    const s = await client();
    // `name` is already unique (the dashboard makes "<id>.webp" and "<id>-sm.webp" pairs)
    const path = `${new Date().toISOString().slice(0, 7)}/${name}`;
    const { error } = await s.storage.from("photos").upload(path, blob, { contentType: blob.type, upsert: false });
    if (error) throw error;
    return s.storage.from("photos").getPublicUrl(path).data.publicUrl;
  }

  async function classifyPhoto(base64, mediaType, menu) {
    if (!cloud) throw new Error("זיהוי תמונות אוטומטי זמין אחרי חיבור השרת (ראו SETUP.md)");
    const s = await client();
    const { data, error } = await s.functions.invoke("classify-photo", { body: { image: base64, media_type: mediaType, menu } });
    if (error) throw error;
    return data;
  }

  // ---------- orders ----------
  // In cloud mode the server re-checks every price and computes the total itself.
  async function createOrder(order) {
    if (cloud) {
      const s = await client();
      const { data, error } = await s.functions.invoke("create-order", { body: order });
      if (error) throw error;
      if (data && data.error) throw new Error(data.error);
      return data; // { number, total, delivery_fee, payment_status, whatsapp_sent, payment_url? }
    }
    return null; // local mode: the shop builds the order itself and sends it via WhatsApp
  }

  function saveLocalOrder(o) {
    try {
      const list = JSON.parse(localStorage.getItem(LOCAL_ORDERS) || "[]");
      list.unshift(o); localStorage.setItem(LOCAL_ORDERS, JSON.stringify(list.slice(0, 50)));
    } catch (e) {}
  }

  async function listOrders() {
    if (!cloud) { try { return JSON.parse(localStorage.getItem(LOCAL_ORDERS) || "[]"); } catch (e) { return []; } }
    const s = await client();
    const { data, error } = await s.from("orders").select("*").order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    return data;
  }

  async function updateOrder(id, patch) {
    if (!cloud) {
      const list = await listOrders(); const o = list.find((x) => x.id === id || x.number === id);
      if (o) Object.assign(o, patch); localStorage.setItem(LOCAL_ORDERS, JSON.stringify(list)); return;
    }
    const s = await client();
    const { error } = await s.from("orders").update(patch).eq("id", id);
    if (error) throw error;
  }

  window.Store = { cloud, load, save, ensureSeeded, resetLocal, signIn, signOut, session, uploadImage, classifyPhoto, createOrder, saveLocalOrder, listOrders, updateOrder };
})();
