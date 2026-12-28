// Admin dashboard for מטעמי הרוש. Hebrew UI, built for a non-technical owner.
(function () {
  const { esc, money, ORDER_STATUS, PAY_STATUS, waLink } = window.Shared;
  const Store = window.Store;
  const $ = (s, el = document) => el.querySelector(s);
  const panel = $("#panel");
  const TAG_LIST = { fish: "מכיל דגים", kids: "מתאים לילדים", veg: "צמחוני", vegan: "טבעוני", glutenfree: "ללא גלוטן", spicy: "חריף" };
  let D = null, dirty = false, tab = "orders", orders = [];

  const toast = (t) => { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2600); };
  const setDirty = (v = true) => { dirty = v; $("#dirty").hidden = !v; };
  const uid = (p) => (p || "x") + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const getP = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const setP = (o, p, v) => { const ks = p.split("."); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] == null ? (a[k] = {}) : a[k]), o); t[last] = v; };
  const sm = (src) => (/\.webp$/.test(src) && !/-sm\.webp$/.test(src) ? src.replace(/\.webp$/, "-sm.webp") : src);
  const catName = (id) => (D.categories.find((c) => c.id === id) || {}).name || "—";
  window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  // ---------- overlay ----------
  const ov = $("#ov");
  function modal(title, body, wide) {
    ov.innerHTML = `<div class="modal" style="${wide ? "width:min(900px,96vw)" : ""}"><div class="modal-head"><h3>${esc(title)}</h3><button class="x" data-close>×</button></div><div class="modal-body">${body}</div></div>`;
    ov.classList.add("open"); return ov.querySelector(".modal");
  }
  const closeModal = () => { ov.classList.remove("open"); ov.innerHTML = ""; };
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest("[data-close]")) closeModal(); });

  // ---------- generic field binding: <input data-k="settings.slogan" data-type="num|bool"> ----------
  function field(label, key, opts = {}) {
    const v = getP(D, key);
    if (opts.type === "bool") return `<label class="chk"><input type="checkbox" data-k="${key}" data-type="bool" ${v ? "checked" : ""}> ${esc(label)}</label>`;
    const input = opts.area ? `<textarea class="in" rows="${opts.rows || 3}" data-k="${key}">${esc(v || "")}</textarea>`
      : `<input class="in" data-k="${key}" ${opts.type === "num" ? 'type="number" min="0" step="any" data-type="num"' : ""} ${opts.ltr ? 'dir="ltr"' : ""} value="${esc(v == null ? "" : v)}" placeholder="${esc(opts.ph || "")}">`;
    return `<div><label class="f">${esc(label)}</label>${input}${opts.help ? `<div style="font-size:13px;color:var(--ink2)">${opts.help}</div>` : ""}</div>`;
  }
  panel.addEventListener("input", (e) => {
    const el = e.target.closest("[data-k]"); if (!el) return;
    let v = el.dataset.type === "bool" ? el.checked : el.value;
    if (el.dataset.type === "num") v = el.value === "" ? null : Number(el.value);
    setP(D, el.dataset.k, v); setDirty();
  });
  panel.addEventListener("change", (e) => { const el = e.target.closest("[data-k][data-type=bool]"); if (el) { setP(D, el.dataset.k, el.checked); setDirty(); } });

  // ---------- save ----------
  async function save() {
    const btn = $("#saveBtn"); btn.disabled = true; btn.textContent = "שומר…";
    try {
      await Store.save({ settings: D.settings, categories: D.categories, items: D.items, photoHashes: D.photoHashes || {} });
      setDirty(false); toast(Store.cloud ? "נשמר ופורסם באתר ✓" : "נשמר בדפדפן הזה ✓");
    } catch (e) {
      toast("השמירה נכשלה: " + (e.message || e));
      if (!Store.cloud && /quota/i.test(String(e))) alert("הדפדפן מלא. במצב מקומי אפשר לשמור מעט תמונות בלבד. אחרי חיבור השרת (SETUP.md) אין הגבלה.");
    }
    btn.disabled = false; btn.textContent = "שמירה ופרסום";
  }
  function downloadDataFile() {
    const content = { version: 1, settings: D.settings, categories: D.categories, items: D.items };
    const text = "// נוצר מלוח הניהול " + new Date().toLocaleString("he-IL") + "\nwindow.SITE_DATA = " + JSON.stringify(content, null, 2) + ";\n";
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); a.download = "site-data.js"; a.click();
  }

  // ==================== ORDERS ====================
  function norm(o) {
    if (o.customer_name !== undefined) return { id: o.id, number: o.number, created: o.created_at, name: o.customer_name, phone: o.phone, email: o.email, fulfillment: o.fulfillment, address: o.address, date: o.req_date, time: o.req_time, lines: o.lines || [], subtotal: +o.subtotal, fee: +o.delivery_fee, total: +o.total, payMethod: o.payment_method, payLabel: o.payment_label, payStatus: o.payment_status, deposit: o.deposit_amount ? { amount: +o.deposit_amount, balance: +o.total - +o.deposit_amount, pct: o.deposit_percent } : null, status: o.status, comments: o.comments, raw: o };
    return { id: o.number, number: o.number, created: o.created, name: o.customer.name, phone: o.customer.phone, email: o.customer.email, fulfillment: o.fulfillment, address: o.address, date: (o.dateText || "").split("/").reverse().join("-"), time: o.time, lines: o.lines, subtotal: o.subtotal, fee: o.deliveryFee, total: o.total, payMethod: "", payLabel: o.paymentLabel, payStatus: o.paymentStatus, deposit: o.deposit, status: o.status || "new", comments: o.comments, raw: o };
  }
  const fmtDate = (s) => (s ? new Date(s).toLocaleDateString("he-IL") : "");
  const fmtReq = (o) => (o.date ? o.date.split("-").reverse().join("/") : "") + " " + (o.time || "");

  async function loadOrders() { try { orders = (await Store.listOrders()).map(norm); } catch (e) { orders = []; toast("טעינת ההזמנות נכשלה: " + e.message); } }

  async function renderOrders() {
    panel.innerHTML = `<div class="panel"><h2>הזמנות</h2><div class="help">${Store.cloud ? "כל ההזמנות מהאתר מופיעות כאן. לחיצה על הזמנה פותחת את כל הפרטים." : "מצב מקומי: מוצגות רק הזמנות שנשלחו מהדפדפן הזה (לבדיקה). ההזמנות האמיתיות מגיעות אלייך בוואטסאפ. כדי שכל ההזמנות יישמרו כאן, צריך לחבר את השרת (SETUP.md)."}</div>
      <div class="toolbar"><select class="in" id="oStatus"><option value="">כל הסטטוסים</option><option value="open" selected>פתוחות (לא נמסרו/בוטלו)</option>${Object.entries(ORDER_STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <input class="in" id="oSearch" placeholder="חיפוש שם / טלפון / מס' הזמנה"><button class="btn btn-ghost btn-sm" id="oReload">רענון</button></div>
      <div style="overflow-x:auto"><table class="tbl" id="oTable"></table></div></div>`;
    await loadOrders(); drawOrders();
    $("#oStatus").onchange = drawOrders; $("#oSearch").oninput = drawOrders; $("#oReload").onclick = async () => { await loadOrders(); drawOrders(); };
  }
  function drawOrders() {
    const st = $("#oStatus").value, q = $("#oSearch").value.trim();
    const list = orders.filter((o) => (st === "open" ? !["delivered", "cancelled"].includes(o.status) : !st || o.status === st) && (!q || [o.name, o.phone, o.number].join(" ").includes(q)));
    $("#oTable").innerHTML = `<tr><th>מס'</th><th class="hide-m">התקבלה</th><th>לקוח</th><th>מועד מבוקש</th><th class="hide-m">אופן</th><th>סה"כ</th><th>תשלום</th><th>סטטוס</th></tr>` +
      (list.map((o) => `<tr data-oid="${esc(o.id)}" style="cursor:pointer"><td dir="ltr">${esc(o.number)}</td><td class="hide-m">${fmtDate(o.created)}</td><td>${esc(o.name)}<br><small dir="ltr">${esc(o.phone)}</small></td><td>${esc(fmtReq(o))}</td><td class="hide-m">${o.fulfillment === "delivery" ? "🚚 משלוח" : "🏠 איסוף"}</td><td>${money(o.total || 0)}</td><td><span class="pill ${esc(o.payStatus)}">${esc(PAY_STATUS[o.payStatus] || o.payStatus || "")}</span></td><td><span class="pill ${esc(o.status)}">${esc(ORDER_STATUS[o.status] || o.status)}</span></td></tr>`).join("") || `<tr><td colspan="8" class="empty">אין הזמנות להצגה</td></tr>`);
  }
  panel.addEventListener("click", (e) => { const r = e.target.closest("[data-oid]"); if (r) openOrder(r.dataset.oid); });

  function openOrder(id) {
    const o = orders.find((x) => String(x.id) === String(id)); if (!o) return;
    const a = o.address;
    const m = modal("הזמנה " + o.number, `
      <p><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone)}" dir="ltr">${esc(o.phone)}</a>${o.email ? " · " + esc(o.email) : ""}</p>
      <p>${o.fulfillment === "delivery" ? `🚚 משלוח: ${esc([a.street, a.house].join(" "))}${a.apt ? ", דירה " + esc(a.apt) : ""}${a.floor ? ", קומה " + esc(a.floor) : ""}, ${esc(a.city)}${a.instructions ? "<br>הוראות: " + esc(a.instructions) : ""}` : "🏠 איסוף עצמי"}<br>📅 ${esc(fmtReq(o))}</p>
      <table class="tbl">${o.lines.map((l) => `<tr><td>${l.qty} × <b>${esc(l.name)}</b>${l.unit ? " (" + esc(l.unit) + ")" : ""}${(l.options || []).map((t) => "<br><small>" + esc(t) + "</small>").join("")}${l.note ? "<br><small>✎ " + esc(l.note) + "</small>" : ""}</td><td>${l.price == null ? "לבירור" : money(l.lineTotal)}</td></tr>`).join("")}
      <tr><td>משלוח</td><td>${money(o.fee || 0)}</td></tr><tr><td><b>סה"כ</b></td><td><b>${money(o.total || 0)}</b></td></tr>
      ${o.deposit ? `<tr><td>💰 מקדמה${o.deposit.pct ? " " + o.deposit.pct + "%" : ""}</td><td><b>${money(o.deposit.amount)}</b></td></tr><tr><td>יתרה באיסוף / משלוח</td><td>${money(o.deposit.balance)}</td></tr>` : ""}</table>
      ${o.comments ? `<div class="help" style="margin-top:10px">הערות: ${esc(o.comments)}</div>` : ""}
      <div class="form-grid" style="margin-top:10px">
        <div><label class="f">סטטוס הזמנה</label><select class="in" id="oSt">${Object.entries(ORDER_STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
        <div><label class="f">תשלום: ${esc(o.payLabel || "")}</label>
          ${o.payMethod === "card" ? `<div class="pill ${esc(o.payStatus)}" style="margin-top:8px">${esc(PAY_STATUS[o.payStatus] || o.payStatus)}</div><div style="font-size:13px;color:var(--ink2)">תשלום באשראי מתעדכן רק מאישור חברת הסליקה.</div>`
          : `<select class="in" id="oPay">${(o.deposit ? ["deposit_pending", "deposit_paid", "paid"] : ["pending", "on_delivery", "paid"]).map((k) => `<option value="${k}" ${o.payStatus === k ? "selected" : ""}>${k === "paid" ? "שולם במלואו (אישרתי בעצמי)" : k === "deposit_paid" ? "מקדמה התקבלה (אישרתי בעצמי)" : PAY_STATUS[k]}</option>`).join("")}</select>`}</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="btn btn-primary" id="oSave">עדכון</button>
      <a class="btn btn-wa" target="_blank" rel="noopener" href="${esc(waLink(String(o.phone).replace(/\D/g, "").replace(/^0/, "972"), "שלום " + o.name + ", לגבי הזמנה " + o.number + " ממטעמי הרוש: "))}">וואטסאפ ללקוח</a></div>`);
    $("#oSave", m).onclick = async () => {
      const patch = {}; const st = $("#oSt", m).value; const pay = $("#oPay", m) && $("#oPay", m).value;
      if (Store.cloud) { patch.status = st; if (pay) patch.payment_status = pay; } else { patch.status = st; if (pay) patch.paymentStatus = pay; }
      try { await Store.updateOrder(o.id, patch); toast("עודכן ✓"); closeModal(); await loadOrders(); if (tab === "orders") drawOrders(); } catch (e) { toast("העדכון נכשל: " + e.message); }
    };
  }

  // ==================== ITEMS ====================
  function renderItems() {
    panel.innerHTML = `<div class="panel"><div class="toolbar"><h2 style="margin:0;flex:1">מנות</h2><input class="in" id="iSearch" placeholder="חיפוש מנה"><button class="btn btn-primary btn-sm" id="iNew">+ מנה חדשה</button></div>
      <div class="help">✓ זמין = אפשר להזמין. בלי ✓ = יופיע "אזל כרגע". "טיוטה" = מוסתר מהלקוחות (למשל מנה חדשה שעוד אין לה מחיר). אחרי שינויים לוחצים "שמירה ופרסום" למעלה.</div>
      <div id="iList"></div></div>`;
    const draw = () => {
      const q = $("#iSearch").value.trim();
      $("#iList").innerHTML = D.categories.map((c) => {
        const list = D.items.filter((i) => i.cat === c.id && (!q || (i.name + i.desc).includes(q)));
        if (!list.length) return "";
        return `<h3 style="margin-top:18px">${esc(c.icon || "")} ${esc(c.name)}</h3><div style="overflow-x:auto"><table class="tbl">${list.map((i) => `<tr>
          <td>${i.photos && i.photos[0] ? `<img src="${esc(sm(i.photos[0]))}" alt="">` : `<div style="width:54px;height:54px;border-radius:10px;background:var(--cream2);display:grid;place-items:center">${esc(c.icon || "")}</div>`}</td>
          <td><b>${esc(i.name)}</b>${i.hidden ? ' <span class="pill cancelled">טיוטה</span>' : ""}${i.featured ? ' <span class="pill">⭐ מומלץ</span>' : ""}<br><small class="hide-m" style="color:var(--ink2)">${esc(i.unit || "")}</small></td>
          <td>${i.price == null ? '<span class="pill new">בלי מחיר</span>' : money(i.price)}</td>
          <td><label class="chk"><input type="checkbox" data-avail="${esc(i.id)}" ${i.available !== false ? "checked" : ""}> זמין</label></td>
          <td><button class="btn btn-ghost btn-sm" data-edit="${esc(i.id)}">עריכה</button></td></tr>`).join("")}</table></div>`;
      }).join("") || `<div class="empty">לא נמצאו מנות</div>`;
    };
    draw(); $("#iSearch").oninput = draw;
    $("#iNew").onclick = () => editItem(null);
  }
  panel.addEventListener("click", (e) => { const b = e.target.closest("[data-edit]"); if (b) editItem(b.dataset.edit); });
  panel.addEventListener("change", (e) => { const a = e.target.closest("[data-avail]"); if (a) { D.items.find((i) => i.id === a.dataset.avail).available = a.checked; setDirty(); } });

  function editItem(id) {
    const isNew = !id;
    const it = isNew ? { id: uid("item"), cat: D.categories[0].id, name: "", desc: "", price: null, unit: "", tags: [], photos: [], options: [], available: true, featured: false, hidden: false } : JSON.parse(JSON.stringify(D.items.find((i) => i.id === id)));
    const optText = (o) => o.choices.map((c) => c.label + (Number(c.extra) ? " | " + c.extra : "")).join("\n");
    const m = modal(isNew ? "מנה חדשה" : "עריכת " + it.name, `
      <div class="form-grid">
        <div><label class="f">שם המנה *</label><input class="in" id="eName" value="${esc(it.name)}"></div>
        <div><label class="f">קטגוריה</label><select class="in" id="eCat">${D.categories.map((c) => `<option value="${esc(c.id)}" ${c.id === it.cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
        <div><label class="f">מחיר ב-₪ (ריק = "מחיר לבירור")</label><input class="in" id="ePrice" type="number" min="0" step="any" value="${it.price == null ? "" : it.price}"></div>
        <div><label class="f">כמות / גודל מנה</label><input class="in" id="eUnit" value="${esc(it.unit || "")}" placeholder="למשל: 12 יח' במגש"></div>
        <div><label class="f">תגית על התמונה</label><input class="in" id="eBadge" value="${esc(it.badge || "")}" placeholder="למשל: חדש!"></div>
      </div>
      <label class="f">תיאור ורכיבים</label><textarea class="in" id="eDesc" rows="3">${esc(it.desc)}</textarea>
      <label class="f">סיווג (מסמנים רק מה שבטוח נכון)</label><div style="display:flex;gap:4px 16px;flex-wrap:wrap">${Object.entries(TAG_LIST).map(([k, v]) => `<label class="chk"><input type="checkbox" class="eTag" value="${k}" ${(it.tags || []).includes(k) ? "checked" : ""}> ${v}</label>`).join("")}</div>
      <div style="display:flex;gap:4px 18px;flex-wrap:wrap"><label class="chk"><input type="checkbox" id="eAvail" ${it.available !== false ? "checked" : ""}> זמין להזמנה</label><label class="chk"><input type="checkbox" id="eFeat" ${it.featured ? "checked" : ""}> ⭐ להציג במומלצים</label><label class="chk"><input type="checkbox" id="eHidden" ${it.hidden ? "checked" : ""}> טיוטה (מוסתר מהלקוחות)</label></div>
      <label class="f">תמונות (הראשונה היא הראשית)</label><div class="ph-list" id="ePhotos"></div>
      <label class="btn btn-ghost btn-sm" style="margin-top:8px">+ הוספת תמונות<input type="file" accept="image/*" multiple id="eFile" hidden></label>
      <label class="f" style="margin-top:14px">אפשרויות בחירה ללקוח (למשל: סוג רוטב)</label><div id="eOpts"></div>
      <button class="btn btn-ghost btn-sm" id="eAddOpt">+ הוספת אפשרות</button>
      <div class="add-row"><button class="btn btn-primary" id="eSave">${isNew ? "הוספת המנה" : "שמירת השינויים"}</button>${isNew ? "" : `<button class="btn btn-ghost" id="eDel" style="color:var(--danger);flex:0">מחיקה</button>`}</div>`, true);
    const drawPhotos = () => { $("#ePhotos", m).innerHTML = it.photos.map((p, i) => `<figure><img src="${esc(sm(p))}" alt="">${i === 0 ? '<span class="first">ראשית</span>' : `<button title="להפוך לראשית" data-first="${i}" style="inset-inline-end:32px">★</button>`}<button data-rmp="${i}" title="הסרה">×</button></figure>`).join("") || '<span style="color:var(--ink2)">אין תמונות</span>'; };
    const drawOpts = () => { $("#eOpts", m).innerHTML = it.options.map((o, i) => `<div class="opt-ed" data-oi="${i}"><div class="form-grid"><div><label class="f">שם האפשרות</label><input class="in oName" value="${esc(o.name)}"></div><div><label class="chk" style="margin-top:34px"><input type="checkbox" class="oReq" ${o.required ? "checked" : ""}> חובה לבחור</label><label class="chk"><input type="checkbox" class="oMulti" ${o.type === "multi" ? "checked" : ""}> אפשר לבחור כמה</label></div></div>
      <label class="f">בחירות: כל שורה = אפשרות. תוספת מחיר אחרי קו: <code>סלמון | 20</code></label><textarea class="in oChoices" rows="3">${esc(optText(o))}</textarea><button class="btn btn-ghost btn-sm" data-rmo="${i}" style="margin-top:6px">הסרת האפשרות</button></div>`).join(""); };
    const readOpts = () => { it.options = [...m.querySelectorAll("[data-oi]")].map((el) => ({ name: $(".oName", el).value.trim(), required: $(".oReq", el).checked, type: $(".oMulti", el).checked ? "multi" : "single", choices: $(".oChoices", el).value.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [label, extra] = l.split("|").map((x) => x.trim()); return { label, extra: Number(extra) || 0 }; }) })).filter((o) => o.name && o.choices.length); };
    drawPhotos(); drawOpts();
    m.addEventListener("click", async (e) => {
      const r = e.target.closest("[data-rmp]"); if (r) { it.photos.splice(+r.dataset.rmp, 1); drawPhotos(); }
      const f = e.target.closest("[data-first]"); if (f) { const [p] = it.photos.splice(+f.dataset.first, 1); it.photos.unshift(p); drawPhotos(); }
      const ro = e.target.closest("[data-rmo]"); if (ro) { readOpts(); it.options.splice(+ro.dataset.rmo, 1); drawOpts(); }
      if (e.target.id === "eAddOpt") { readOpts(); it.options.push({ name: "", required: true, type: "single", choices: [] }); drawOpts(); }
      if (e.target.id === "eDel" && confirm("למחוק את " + it.name + "?")) { D.items = D.items.filter((x) => x.id !== it.id); setDirty(); closeModal(); render(); }
      if (e.target.id === "eSave") {
        const name = $("#eName", m).value.trim(); if (!name) { toast("חסר שם למנה"); return; }
        readOpts();
        const pv = $("#ePrice", m).value;
        Object.assign(it, { name, cat: $("#eCat", m).value, price: pv === "" ? null : Number(pv), unit: $("#eUnit", m).value.trim(), badge: $("#eBadge", m).value.trim(), desc: $("#eDesc", m).value.trim(), tags: [...m.querySelectorAll(".eTag:checked")].map((x) => x.value), available: $("#eAvail", m).checked, featured: $("#eFeat", m).checked, hidden: $("#eHidden", m).checked });
        const i = D.items.findIndex((x) => x.id === it.id); if (i >= 0) D.items[i] = it; else D.items.push(it);
        setDirty(); closeModal(); render(); toast("עודכן. לא לשכוח \"שמירה ופרסום\"");
      }
    });
    $("#eFile", m).onchange = async (e) => {
      for (const file of e.target.files) { try { const p = await processImage(file); const url = await publishImage(p); it.photos.push(url); (D.photoHashes = D.photoHashes || {})[url] = p.hash; } catch (err) { toast("העלאה נכשלה: " + err.message); } }
      drawPhotos(); e.target.value = "";
    };
  }

  // ==================== IMAGES: resize, hash, upload ====================
  async function loadBitmap(file) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) { const url = URL.createObjectURL(file); const img = new Image(); img.src = url; await img.decode(); return img; }
  }
  function toBlob(bmp, max, q) {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob((b) => res(b), "image/webp", q));
  }
  function aHash(bmp) { // 16×16 average hash, used to find duplicate photos
    const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d"); g.drawImage(bmp, 0, 0, 16, 16);
    const px = g.getImageData(0, 0, 16, 16).data; const L = []; for (let i = 0; i < px.length; i += 4) L.push(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114);
    const avg = L.reduce((a, b) => a + b, 0) / L.length; return L.map((v) => (v > avg ? "1" : "0")).join("");
  }
  const hamming = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; };
  async function processImage(file) {
    const bmp = await loadBitmap(file);
    const [large, small] = await Promise.all([toBlob(bmp, 1400, 0.8), toBlob(bmp, 640, 0.74)]);
    return { file, large, small, hash: aHash(bmp), preview: URL.createObjectURL(small) };
  }
  async function publishImage(p) {
    const base = uid("p");
    if (!Store.cloud) return await Store.uploadImage(p.small, base + ".webp"); // local mode keeps a small copy only
    const url = await Store.uploadImage(p.large, base + ".webp");
    await Store.uploadImage(p.small, base + "-sm.webp");
    return url;
  }
  const blobToB64 = (b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.readAsDataURL(b); });

  // ==================== PHOTO UPLOAD + AI ====================
  let queue = [];
  function renderPhotos() {
    panel.innerHTML = `<div class="panel"><h2>העלאת תמונות וזיהוי אוטומטי</h2>
      <div class="help">1. בוחרים הרבה תמונות בבת אחת (אפשר לגרור לכאן).<br>2. המערכת מקטינה אותן לאתר, מסמנת תמונות כפולות${Store.cloud ? ", ומזהה בעזרת AI מה המנה ולאיזו קטגוריה היא שייכת" : ""}.<br>3. על כל תמונה את מחליטה: לשייך למנה קיימת, ליצור מנה חדשה (נשמרת כטיוטה), להוסיף לגלריה, או לדלג. שום דבר לא מתפרסם בלי אישור שלך.<br>
      ${Store.cloud ? "ה-AI לא קובע מחירים, רכיבים, אלרגנים או סיווג תזונתי. את אלה ממלאים רק ידנית." : "<b>זיהוי AI יפעל אחרי חיבור השרת (SETUP.md). עד אז אפשר לשייך ידנית.</b>"}</div>
      <label class="drop" id="drop">📷 לחצי לבחירת תמונות או גררי אותן לכאן<input type="file" id="pFiles" accept="image/*" multiple hidden></label>
      <div class="toolbar" style="margin-top:12px" id="pBulk" hidden><button class="btn btn-primary btn-sm" id="pApproveAll">אישור כל ההצעות שלא סומנו ככפולות</button><span id="pCount" style="color:var(--ink2)"></span></div>
      <div class="review" id="pReview"></div></div>`;
    const drop = $("#drop");
    $("#pFiles").onchange = (e) => addFiles(e.target.files);
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); addFiles(e.dataTransfer.files); });
    $("#pApproveAll").onclick = async () => { for (const q of queue.filter((q) => !q.done && !q.dup && !q.busy)) await approve(q); };
    drawQueue();
  }
  async function addFiles(files) {
    const known = Object.values(D.photoHashes || {});
    for (const file of [...files].filter((f) => f.type.startsWith("image/"))) {
      const q = { id: uid("q"), name: file.name, busy: true, status: "מקטין…", target: "", cat: D.categories[0].id, title: "", desc: "" };
      queue.push(q); drawQueue();
      try {
        Object.assign(q, await processImage(file));
        const dupKnown = known.some((h) => hamming(h, q.hash) <= 12);
        const dupBatch = queue.find((o) => o !== q && o.hash && hamming(o.hash, q.hash) <= 12);
        q.dup = dupKnown ? "דומה מאוד לתמונה שכבר באתר" : dupBatch ? "כפולה של " + dupBatch.name : "";
        q.status = ""; q.target = "gallery";
        if (Store.cloud && !q.dup) {
          q.status = "AI מזהה…"; drawQueue();
          try {
            const r = await Store.classifyPhoto(await blobToB64(q.small), "image/webp", { categories: D.categories.map((c) => ({ id: c.id, name: c.name })), items: D.items.map((i) => ({ id: i.id, name: i.name, cat: i.cat, desc: i.desc })) });
            q.ai = r;
            if (r.is_food === false) q.status = "נראה שזו לא תמונת אוכל";
            if (r.category_id && D.categories.some((c) => c.id === r.category_id)) q.cat = r.category_id;
            q.title = r.suggested_name || ""; q.desc = r.suggested_description || "";
            q.target = r.matched_item_id && D.items.some((i) => i.id === r.matched_item_id) ? r.matched_item_id : r.is_food === false ? "gallery" : "new";
            if (q.status === "AI מזהה…") q.status = "";
          } catch (e) { q.status = "הזיהוי נכשל: " + e.message; }
        }
      } catch (e) { q.status = "לא הצלחתי לקרוא את הקובץ"; q.dup = "שגיאה"; }
      q.busy = false; drawQueue();
    }
  }
  function drawQueue() {
    const box = $("#pReview"); if (!box) return;
    $("#pBulk").hidden = !queue.length; $("#pCount").textContent = `${queue.filter((q) => q.done).length} אושרו מתוך ${queue.length}`;
    box.innerHTML = queue.map((q) => `<div class="rv ${q.done ? "done" : ""}" data-q="${q.id}">
      ${q.preview ? `<img src="${q.preview}" alt="">` : `<div style="aspect-ratio:4/3;background:var(--cream2);display:grid;place-items:center">⏳</div>`}
      <div class="b"><small style="color:var(--ink2)">${esc(q.name)}</small>
        ${q.dup ? `<div class="warn">⚠ ${esc(q.dup)}</div>` : ""}
        ${q.status ? `<div class="ai">${esc(q.status)}</div>` : ""}
        ${q.ai && q.ai.food_type ? `<div class="ai">🤖 זיהוי: ${esc(q.ai.food_type)} · ביטחון: ${esc({ high: "גבוה", medium: "בינוני", low: "נמוך" }[q.ai.confidence] || q.ai.confidence || "")}${q.ai.notes ? "<br>" + esc(q.ai.notes) : ""}</div>` : ""}
        ${q.done ? `<b>✓ ${esc(q.done)}</b>` : q.busy ? "" : `
        <label class="f" style="margin:4px 0 0">מה לעשות עם התמונה?</label>
        <select class="in" data-f="target"><option value="gallery" ${q.target === "gallery" ? "selected" : ""}>להוסיף לגלריה בלבד</option><option value="new" ${q.target === "new" ? "selected" : ""}>ליצור מנה חדשה (טיוטה)</option><optgroup label="לשייך למנה קיימת">${D.items.map((i) => `<option value="${esc(i.id)}" ${q.target === i.id ? "selected" : ""}>${esc(i.name)} (${esc(catName(i.cat))})</option>`).join("")}</optgroup><option value="skip">לדלג</option></select>
        ${q.target === "new" ? `<select class="in" data-f="cat">${D.categories.map((c) => `<option value="${esc(c.id)}" ${q.cat === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
          <input class="in" data-f="title" value="${esc(q.title)}" placeholder="שם המנה"><textarea class="in" data-f="desc" rows="2" placeholder="תיאור קצר">${esc(q.desc)}</textarea>` : ""}
        <div class="acts"><button class="btn btn-primary btn-sm" data-ok="${q.id}">אישור</button><button class="btn btn-ghost btn-sm" data-skip="${q.id}">דילוג</button></div>`}
      </div></div>`).join("");
  }
  panel.addEventListener("change", (e) => { const c = e.target.closest("[data-q]"); const fld = e.target.dataset.f; if (!c || !fld) return; const q = queue.find((x) => x.id === c.dataset.q); q[fld] = e.target.value; if (fld === "target") drawQueue(); });
  panel.addEventListener("input", (e) => { const c = e.target.closest("[data-q]"); const fld = e.target.dataset.f; if (!c || !fld || fld === "target") return; queue.find((x) => x.id === c.dataset.q)[fld] = e.target.value; });
  panel.addEventListener("click", async (e) => {
    const ok = e.target.closest("[data-ok]"), sk = e.target.closest("[data-skip]");
    if (ok) await approve(queue.find((x) => x.id === ok.dataset.ok));
    if (sk) { const q = queue.find((x) => x.id === sk.dataset.skip); q.done = "דולג"; drawQueue(); }
  });
  async function approve(q) {
    if (!q || q.done) return;
    if (q.target === "skip") { q.done = "דולג"; drawQueue(); return; }
    if (q.target === "new" && !q.title.trim()) { toast("חסר שם למנה החדשה"); return; }
    q.busy = true; q.status = "מעלה…"; drawQueue();
    try {
      const url = await publishImage(q);
      (D.photoHashes = D.photoHashes || {})[url] = q.hash;
      if (q.target === "gallery") { D.settings.gallery = D.settings.gallery || []; D.settings.gallery.push(url); q.done = "נוסף לגלריה"; }
      else if (q.target === "new") { D.items.push({ id: uid("item"), cat: q.cat, name: q.title.trim(), desc: q.desc.trim(), price: null, unit: "", tags: [], photos: [url], options: [], available: true, featured: false, hidden: true }); q.done = "נוצרה טיוטה: " + q.title + " (צריך להוסיף מחיר ולהסיר 'טיוטה' בלשונית מנות)"; }
      else { const it = D.items.find((i) => i.id === q.target); it.photos = it.photos || []; it.photos.push(url); q.done = "נוסף למנה " + it.name; }
      q.status = ""; setDirty();
    } catch (e) { q.status = "ההעלאה נכשלה: " + e.message; }
    q.busy = false; drawQueue();
  }

  // ==================== CATEGORIES ====================
  function renderCats() {
    panel.innerHTML = `<div class="panel"><div class="toolbar"><h2 style="margin:0;flex:1">קטגוריות</h2><button class="btn btn-primary btn-sm" id="cNew">+ קטגוריה</button></div>
      <div class="help">קטגוריה בלי מנות לא מוצגת באתר. החיצים משנים את הסדר. "תמונה להמחשה" מוצגת במנות של הקטגוריה שאין להן תמונה משלהן.</div>
      <div style="overflow-x:auto"><table class="tbl"><tr><th></th><th>אייקון</th><th>שם</th><th>תמונת קטגוריה</th><th class="hide-m">תמונה להמחשה</th><th>מנות</th><th></th></tr>${D.categories.map((c, i) => `<tr>
        <td><button class="x" data-up="${i}" title="למעלה">↑</button></td>
        <td><input class="in" style="width:60px" data-k="categories.${i}.icon" value="${esc(c.icon || "")}"></td>
        <td><input class="in" data-k="categories.${i}.name" value="${esc(c.name)}"></td>
        <td>${c.image ? `<img src="${esc(sm(c.image))}" alt="">` : ""}<label class="btn btn-ghost btn-sm">החלפה<input type="file" accept="image/*" hidden data-catimg="${i}" data-field="image"></label></td>
        <td class="hide-m">${c.fallback ? `<img src="${esc(sm(c.fallback))}" alt="">` : ""}<label class="btn btn-ghost btn-sm">${c.fallback ? "החלפה" : "הוספה"}<input type="file" accept="image/*" hidden data-catimg="${i}" data-field="fallback"></label>${c.fallback ? `<button class="btn btn-ghost btn-sm" data-nofb="${i}">הסרה</button>` : ""}</td>
        <td>${D.items.filter((x) => x.cat === c.id).length}</td>
        <td>${D.items.some((x) => x.cat === c.id) ? "" : `<button class="btn btn-ghost btn-sm" data-delcat="${i}">מחיקה</button>`}</td></tr>`).join("")}</table></div></div>`;
    $("#cNew").onclick = () => { const n = prompt("שם הקטגוריה החדשה"); if (n) { D.categories.push({ id: uid("cat"), name: n.trim(), icon: "🍽️", image: "" }); setDirty(); renderCats(); } };
  }
  panel.addEventListener("click", (e) => {
    const up = e.target.closest("[data-up]"); if (up && +up.dataset.up > 0) { const i = +up.dataset.up; [D.categories[i - 1], D.categories[i]] = [D.categories[i], D.categories[i - 1]]; setDirty(); renderCats(); }
    const dc = e.target.closest("[data-delcat]"); if (dc && confirm("למחוק את הקטגוריה?")) { D.categories.splice(+dc.dataset.delcat, 1); setDirty(); renderCats(); }
    const nf = e.target.closest("[data-nofb]"); if (nf) { D.categories[+nf.dataset.nofb].fallback = ""; setDirty(); renderCats(); }
  });
  panel.addEventListener("change", async (e) => {
    const ci = e.target.closest("[data-catimg]"), hi = e.target.closest("[data-heroimg]");
    if (!ci && !hi) return;
    const f = e.target.files[0]; if (!f) return;
    try { const url = await publishImage(await processImage(f)); if (ci) D.categories[+ci.dataset.catimg][ci.dataset.field] = url; else D.settings.heroImage = url; setDirty(); render(); } catch (err) { toast("העלאה נכשלה: " + err.message); }
  });

  // ==================== DELIVERY & PAYMENTS ====================
  function renderDelivery() {
    const s = D.settings; s.deliveryAreas = s.deliveryAreas || [];
    panel.innerHTML = `<div class="panel"><h2>איסוף ומשלוחים</h2>
      ${field("לאפשר איסוף עצמי", "settings.fulfillment.pickup", { type: "bool" })}${field("לאפשר משלוחים", "settings.fulfillment.delivery", { type: "bool" })}
      ${field("כתובת לאיסוף עצמי", "settings.pickupAddress", { ph: "רחוב, מספר, עיר", help: "אם ריק: הלקוח יראה שהכתובת תישלח בוואטסאפ" })}
      <h3 style="margin-top:18px">אזורי משלוח ומחירים</h3><div class="help">לקוח שבוחר עיר מהרשימה מקבל את מחיר המשלוח אוטומטית. דמי משלוח ריקים = "מחיר משלוח בתיאום".</div>
      ${field("משלוחים רק לערים שברשימה", "settings.deliveryOnlyListed", { type: "bool" })}
      <table class="tbl"><tr><th>עיר / יישוב</th><th>דמי משלוח ₪</th><th>מינימום הזמנה ₪</th><th>משלוח חינם מעל ₪</th><th></th></tr>
      ${s.deliveryAreas.map((a, i) => `<tr><td><input class="in" data-k="settings.deliveryAreas.${i}.city" value="${esc(a.city)}"></td><td><input class="in" type="number" min="0" data-type="num" data-k="settings.deliveryAreas.${i}.fee" value="${a.fee ?? ""}"></td><td><input class="in" type="number" min="0" data-type="num" data-k="settings.deliveryAreas.${i}.min" value="${a.min ?? ""}"></td><td><input class="in" type="number" min="0" data-type="num" data-k="settings.deliveryAreas.${i}.freeFrom" value="${a.freeFrom ?? ""}"></td><td><button class="btn btn-ghost btn-sm" data-rmarea="${i}">הסרה</button></td></tr>`).join("")}</table>
      <button class="btn btn-ghost btn-sm" id="addArea" style="margin-top:8px">+ אזור משלוח</button></div>
      <div class="panel"><h2>אמצעי תשלום</h2>
      <div class="deposit-box dep-admin" style="margin-bottom:14px"><b>💰 מקדמה מראש</b>
      ${field("לחייב מקדמה כדי לאשר הזמנה", "settings.deposit.enabled", { type: "bool" })}
      <div class="form-grid">${field("אחוז המקדמה", "settings.deposit.percent", { type: "num", help: "למשל 40 = 40% מהסכום. היתרה משולמת באיסוף / במשלוח." })}
      ${field("מספר לקבלת Bit", "settings.deposit.bitPhone", { ltr: true, help: "המספר שאליו הלקוח מעביר את המקדמה ב-Bit" })}</div>
      ${field("הודעה ללקוח על המקדמה", "settings.deposit.note", { help: "כאן אפשר לכתוב גם את מדיניות הביטול שלך" })}
      <small>כשהמקדמה פעילה, "תשלום באיסוף" לא מוצג ללקוח (כי משלמים מקדמה מראש). ההזמנה מסומנת "ממתין למקדמה" עד שאת מסמנת שהכסף התקבל.</small></div>
      ${field("תשלום באיסוף / במשלוח", "settings.payments.onPickup.enabled", { type: "bool" })}${field("הטקסט שהלקוח רואה", "settings.payments.onPickup.label")}
      <hr style="border:0;border-top:1px solid var(--beige);margin:14px 0">
      ${field("Bit", "settings.payments.bit.enabled", { type: "bool" })}${field("קישור לתשלום ב-Bit (לא חובה)", "settings.payments.bit.link", { ltr: true, ph: "https://", help: "אם יש לך קישור תשלום של Bit לעסקים. בלי קישור הלקוח יעביר לפי תיאום. התשלום מסומן 'ממתין' עד שאת מאשרת בהזמנה." })}
      ${field("PayBox", "settings.payments.paybox.enabled", { type: "bool" })}${field("קישור לקבוצת PayBox (לא חובה)", "settings.payments.paybox.link", { ltr: true, ph: "https://payboxapp.page.link/..." })}
      <hr style="border:0;border-top:1px solid var(--beige);margin:14px 0">
      ${Store.cloud ? field("כרטיס אשראי (סליקה אונליין)", "settings.payments.card.enabled", { type: "bool", }) + `<div class="help">דורש חשבון אצל חברת סליקה ישראלית וחיבור שלה בשרת (SETUP.md, שלב 5). תשלום באשראי מסומן "שולם" רק אחרי אישור מחברת הסליקה.</div>`
        : `<div class="help">💳 כרטיס אשראי אונליין: יופעל אחרי חיבור השרת וחברת סליקה (SETUP.md).</div>`}
      </div>`;
    $("#addArea").onclick = () => { s.deliveryAreas.push({ city: "", fee: 0, min: null, freeFrom: null }); setDirty(); renderDelivery(); };
  }
  panel.addEventListener("click", (e) => { const r = e.target.closest("[data-rmarea]"); if (r) { D.settings.deliveryAreas.splice(+r.dataset.rmarea, 1); setDirty(); renderDelivery(); } });

  // ==================== HOURS ====================
  function renderHours() {
    panel.innerHTML = `<div class="panel"><h2>שעות פעילות והזמנה מראש</h2>
      ${field("כמה שעות מראש חייבים להזמין?", "settings.minLeadHours", { type: "num", help: "למשל 24 = הזמנה למחר לפחות. הלקוח לא יוכל לבחור מועד מוקדם יותר." })}
      <div class="help" style="margin-top:12px">אלו השעות שבהן אפשר לאסוף או לקבל משלוח. הלקוח בוחר שעה בקפיצות של חצי שעה.</div>
      <table class="tbl"><tr><th>יום</th><th>פתיחה</th><th>סגירה</th><th>סגור</th></tr>${D.settings.hours.map((h, i) => `<tr><td><b>${esc(h.day)}</b></td><td><input class="in" type="time" data-k="settings.hours.${i}.open" value="${esc(h.open)}"></td><td><input class="in" type="time" data-k="settings.hours.${i}.close" value="${esc(h.close)}"></td><td><input type="checkbox" data-type="bool" data-k="settings.hours.${i}.closed" ${h.closed ? "checked" : ""}></td></tr>`).join("")}</table></div>`;
  }

  // ==================== BRAND ====================
  function renderBrand() {
    const s = D.settings;
    panel.innerHTML = `<div class="panel"><h2>מיתוג ופרטי קשר</h2><div class="form-grid">
      ${field("שם העסק", "settings.name")}${field("סלוגן", "settings.slogan")}${field("שורת תיאור", "settings.tagline")}${field("כשרות", "settings.kashrut")}${field("שם הבעלים", "settings.owner")}
      ${field("טלפון לתצוגה", "settings.phoneDisplay", { ltr: true })}${field("מספר וואטסאפ (בפורמט בינלאומי, בלי +)", "settings.whatsapp", { ltr: true, help: "לדוגמה 972525467222. לכאן מגיעות ההזמנות" })}
      ${field("אינסטגרם (בלי @)", "settings.instagram", { ltr: true })}${field("אימייל (לא חובה)", "settings.email", { ltr: true })}</div>
      ${field("כותרת ראשית בעמוד הבית", "settings.heroTitle")}${field("טקסט מתחת לכותרת", "settings.heroText", { area: true, rows: 2 })}
      <label class="f">תמונה ראשית</label><div class="ph-list"><figure><img src="${esc(sm(s.heroImage || ""))}" alt="" style="width:200px"></figure></div><label class="btn btn-ghost btn-sm" style="margin-top:6px">החלפת תמונה<input type="file" accept="image/*" hidden data-heroimg="1"></label>
      ${field("על מוריה והמטבח (אודות)", "settings.about", { area: true, rows: 5 })}</div>
      <div class="panel"><h2>גלריה</h2><div class="help">מוסיפים תמונות לגלריה בלשונית "העלאת תמונות". כאן אפשר להסיר.</div>
      <div class="ph-list">${(s.gallery || []).map((g, i) => `<figure><img src="${esc(sm(g))}" alt=""><button data-rmgal="${i}">×</button></figure>`).join("")}</div></div>
      ${Store.cloud ? "" : `<div class="panel"><h2>גיבוי ופרסום במצב מקומי</h2><div class="help">במצב מקומי השינויים נשמרים רק בדפדפן הזה. כדי לפרסם אותם לכולם, מורידים את קובץ התפריט ושולחים אותו למי שמתחזק את האתר (מחליפים את js/site-data.js).</div>
        <button class="btn btn-ghost btn-sm" id="dlData">הורדת קובץ התפריט</button> <button class="btn btn-ghost btn-sm" id="resetLocal" style="color:var(--danger)">ביטול כל השינויים המקומיים</button></div>`}`;
    if ($("#dlData")) $("#dlData").onclick = downloadDataFile;
    if ($("#resetLocal")) $("#resetLocal").onclick = async () => { if (confirm("לחזור לתפריט המקורי ולמחוק את השינויים בדפדפן הזה?")) { Store.resetLocal(); D = await Store.load(); setDirty(false); render(); } };
  }
  panel.addEventListener("click", (e) => { const g = e.target.closest("[data-rmgal]"); if (g) { D.settings.gallery.splice(+g.dataset.rmgal, 1); setDirty(); renderBrand(); } });

  // ==================== STATS ====================
  async function renderStats() {
    panel.innerHTML = `<div class="panel">טוען…</div>`;
    await loadOrders();
    const valid = orders.filter((o) => o.status !== "cancelled");
    const sum = (a) => a.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const now = new Date(); const ym = (d) => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0"); };
    const thisM = valid.filter((o) => o.created && ym(o.created) === ym(now));
    const dishes = {}; valid.forEach((o) => o.lines.forEach((l) => { dishes[l.name] = dishes[l.name] || { qty: 0, rev: 0 }; dishes[l.name].qty += l.qty; dishes[l.name].rev += Number(l.lineTotal) || 0; }));
    const top = Object.entries(dishes).sort((a, b) => b[1].qty - a[1].qty).slice(0, 10);
    const months = {}; valid.forEach((o) => { if (!o.created) return; const k = ym(o.created); months[k] = months[k] || { n: 0, rev: 0 }; months[k].n++; months[k].rev += Number(o.total) || 0; });
    const maxQ = Math.max(1, ...top.map((t) => t[1].qty));
    panel.innerHTML = `${Store.cloud ? "" : `<div class="help">מצב מקומי: הנתונים מבוססים רק על הזמנות שנשלחו מהדפדפן הזה. אחרי חיבור השרת כל ההזמנות ייספרו.</div>`}
      <div class="stats"><div class="stat"><b>${valid.length}</b><span>הזמנות (סה"כ)</span></div><div class="stat"><b>${money(sum(valid))}</b><span>מכירות (סה"כ)</span></div>
      <div class="stat"><b>${thisM.length}</b><span>הזמנות החודש</span></div><div class="stat"><b>${money(sum(thisM))}</b><span>מכירות החודש</span></div>
      <div class="stat"><b>${valid.length ? money(sum(valid) / valid.length) : "—"}</b><span>ממוצע להזמנה</span></div>
      <div class="stat"><b>${valid.filter((o) => o.fulfillment === "delivery").length} / ${valid.filter((o) => o.fulfillment !== "delivery").length}</b><span>משלוח / איסוף</span></div></div>
      <div class="panel"><h2>המנות הנמכרות ביותר</h2><table class="tbl"><tr><th>מנה</th><th>כמות</th><th style="width:40%"></th><th>הכנסה</th></tr>${top.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${v.qty}</td><td><div class="bar" style="width:${(v.qty / maxQ) * 100}%"></div></td><td>${money(v.rev)}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">עדיין אין נתונים</td></tr>`}</table></div>
      <div class="panel"><h2>לפי חודש</h2><table class="tbl"><tr><th>חודש</th><th>הזמנות</th><th>מכירות</th></tr>${Object.entries(months).sort().reverse().map(([k, v]) => `<tr><td>${k.split("-").reverse().join("/")}</td><td>${v.n}</td><td>${money(v.rev)}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">עדיין אין נתונים</td></tr>`}</table></div>`;
  }

  // ---------- tabs ----------
  const R = { orders: renderOrders, items: renderItems, photos: renderPhotos, cats: renderCats, delivery: renderDelivery, hours: renderHours, brand: renderBrand, stats: renderStats };
  function render() { R[tab](); }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; tab = b.dataset.tab; document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("on", x === b)); render(); });
  $("#saveBtn").onclick = save;
  $("#logoutBtn").onclick = async () => { await Store.signOut(); location.reload(); };

  async function start() {
    D = await Store.load();
    try { await Store.ensureSeeded(D); } catch (e) { toast("העתקת התפריט לשרת נכשלה: " + e.message); }
    $("#login").hidden = true; $("#app").hidden = false;
    $("#modeBadge").textContent = Store.cloud ? "מחובר לשרת" : "מצב מקומי (תצוגה)"; $("#modeBadge").classList.toggle("cloud", Store.cloud);
    $("#logoutBtn").hidden = !Store.cloud;
    render();
  }
  (async function init() {
    if (!Store.cloud) return start();
    if (await Store.session()) return start();
    $("#login").hidden = false;
    $("#loginForm").onsubmit = async (e) => {
      e.preventDefault(); $("#lErr").textContent = "";
      try { await Store.signIn($("#lEmail").value.trim(), $("#lPass").value); start(); } catch (err) { $("#lErr").textContent = /Invalid login/i.test(err.message) ? "אימייל או סיסמה שגויים" : err.message; }
    };
  })();
})();
