// Customer-facing shop: menu, cart, checkout, WhatsApp order.
(function () {
  const { esc, money, unitPrice, pickLabels, deliveryFee, orderNumber, orderText, waLink, depositFor } = window.Shared;
  const $ = (s, el = document) => el.querySelector(s);
  const CART_KEY = "harosh_cart_v1";
  const TAGS = { fish: { label: "מכיל דגים", cls: "" }, kids: { label: "ילדים אוהבים", cls: "gold" }, veg: { label: "צמחוני", cls: "olive" }, vegan: { label: "טבעוני", cls: "olive" }, glutenfree: { label: "ללא גלוטן", cls: "olive" }, spicy: { label: "חריף", cls: "gold" } };
  const DIETS = [
    { id: "fish", label: "🐟 עם דגים", test: (i) => (i.tags || []).includes("fish") },
    { id: "nofish", label: "ללא דגים", test: (i) => !(i.tags || []).includes("fish") },
    { id: "kids", label: "לילדים", test: (i) => (i.tags || []).includes("kids") },
    { id: "veg", label: "🌿 צמחוני", test: (i) => (i.tags || []).includes("veg") },
    { id: "glutenfree", label: "ללא גלוטן", test: (i) => (i.tags || []).includes("glutenfree") }
  ];

  let D, S; // data, settings
  let cart = [];
  const f = { q: "", cat: "all", diet: null };

  const sm = (src) => (/^img\/photos\/|supabase/.test(src) && /\.webp$/.test(src) && !/-sm\.webp$/.test(src) ? src.replace(/\.webp$/, "-sm.webp") : src);
  const cat = (id) => D.categories.find((c) => c.id === id) || {};
  const item = (id) => D.items.find((i) => i.id === id);
  const visibleItems = () => D.items.filter((i) => !i.hidden); // sold-out items stay visible (marked); drafts are hidden
  const toast = (t) => { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2200); };

  function photoHtml(it, big) {
    if (it.photos && it.photos.length) return `<img src="${esc(big ? it.photos[0] : sm(it.photos[0]))}" alt="${esc(it.name)}" loading="lazy">`;
    const c = cat(it.cat);
    if (c.fallback) return `<img src="${esc(c.fallback)}" alt="" loading="lazy"><span class="illus">תמונה להמחשה</span>`;
    return `<div class="noimg"><img src="img/logo.png" alt="" class="wm"><span>${esc(c.icon || "🍽️")}</span></div>`;
  }

  // ---------- page text ----------
  function applySettings() {
    document.querySelectorAll("[data-s]").forEach((el) => { const v = S[el.dataset.s]; if (v) el.textContent = v; });
    document.querySelectorAll(".kosher,.kosher-foot").forEach((el) => (el.hidden = !S.kashrut));
    if (S.heroImage) $("#heroBg").style.backgroundImage = `url("${S.heroImage}")`;
    const wa = waLink(S.whatsapp, "שלום מוריה, ");
    ["#heroWa", "#waFloat", "#cWa"].forEach((s) => ($(s).href = wa));
    const ig = "https://www.instagram.com/" + S.instagram + "/";
    $("#aboutIg").href = ig; $("#cIg").href = ig; $("#cIg").textContent = "@" + S.instagram;
    $("#cMail").href = "mailto:" + (S.email || ""); $("#cMail").textContent = S.email || ""; $("#cMailP").hidden = !S.email;
    $("#cPhone").href = "tel:+" + S.whatsapp; $("#cPhone").textContent = S.phoneDisplay;
    $("#cHours").innerHTML = (S.hours || []).map((h) => `<tr><td>${esc(h.day)}</td><td>${h.closed ? "סגור" : esc(h.open + "–" + h.close)}</td></tr>`).join("");
    $("#cPickup").textContent = S.pickupAddress ? "כתובת לאיסוף: " + S.pickupAddress : "";
    $("#year").textContent = new Date().getFullYear();
    const withPhotos = D.items.filter((i) => i.photos && i.photos.length);
    $("#aboutPics").innerHTML = withPhotos.slice(0, 3).map((i) => `<img src="${esc(sm(i.photos[0]))}" alt="${esc(i.name)}" loading="lazy">`).join("");
    $("#galleryList").innerHTML = (S.gallery || []).map((g) => `<img src="${esc(sm(g))}" data-full="${esc(g)}" alt="מנות של מטעמי הרוש מאירוע" loading="lazy">`).join("");
    if (!(S.gallery || []).length) $("#gallery").hidden = true;
  }

  // ---------- menu ----------
  const activeCats = () => D.categories.filter((c) => D.items.some((i) => i.cat === c.id && !i.hidden));

  function renderCats() {
    $("#catTiles").innerHTML = activeCats().map((c) => `<button class="cat-tile" data-cat="${esc(c.id)}">${c.image ? `<img src="${esc(sm(c.image))}" alt="" loading="lazy">` : `<div class="noimg">${esc(c.icon || "🍽️")}</div>`}<span>${esc(c.name)}</span></button>`).join("");
    $("#catChips").innerHTML = `<button class="chip ${f.cat === "all" ? "on" : ""}" data-chip="all">הכל</button>` + activeCats().map((c) => `<button class="chip ${f.cat === c.id ? "on" : ""}" data-chip="${esc(c.id)}">${esc(c.icon || "")} ${esc(c.name)}</button>`).join("");
    const diets = DIETS.filter((d) => D.items.some(d.test) && !D.items.every(d.test));
    $("#dietChips").innerHTML = diets.map((d) => `<button class="chip diet ${f.diet === d.id ? "on" : ""}" data-diet="${d.id}">${d.label}</button>`).join("");
    $("#dietChips").hidden = !diets.length;
  }

  function cardHtml(it, i) {
    const soldOut = it.available === false;
    const tags = (it.tags || []).map((t) => TAGS[t] ? `<span class="tag ${TAGS[t].cls}">${TAGS[t].label}</span>` : "").join("");
    const opts = (it.options || []).map((o) => `${esc(o.name)}: ${o.choices.length} אפשרויות`).join(" · ");
    const priceHtml = it.price == null ? `<span class="price" style="font-size:17px">מחיר לבירור</span>` : `<span class="price">${money(it.price)}</span>`;
    return `<article class="card" style="animation-delay:${Math.min(i, 8) * 40}ms" data-id="${esc(it.id)}">
      <div class="ph" data-open="${esc(it.id)}">${photoHtml(it)}${soldOut ? '<span class="badge out">אזל כרגע</span>' : it.badge ? `<span class="badge">${esc(it.badge)}</span>` : ""}</div>
      <div class="body">
        <h4>${esc(it.name)}</h4>
        <p class="desc">${esc(it.desc)}</p>
        <div class="meta">${it.unit ? `<span class="tag gold">${esc(it.unit)}</span>` : ""}${tags}</div>
        ${opts ? `<div class="opts">${opts}</div>` : ""}
        <div class="foot">${priceHtml}
          ${soldOut ? "" : `<span class="qty" aria-label="כמות"><button data-q="1" aria-label="הוספה">+</button><span>1</span><button data-q="-1" aria-label="הפחתה">−</button></span>
          <button class="btn btn-primary btn-sm" data-add="${esc(it.id)}">${it.options && it.options.length ? "בחירה" : "הוספה"}</button>`}
        </div>
      </div></article>`;
  }

  function matches(it) {
    if (f.cat !== "all" && it.cat !== f.cat) return false;
    if (f.diet) { const d = DIETS.find((x) => x.id === f.diet); if (d && !d.test(it)) return false; }
    if (f.q) {
      const hay = [it.name, it.desc, it.unit, cat(it.cat).name, ...(it.options || []).flatMap((o) => o.choices.map((c) => c.label))].join(" ").toLowerCase();
      return f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
    }
    return true;
  }

  function renderMenu() {
    const cats = activeCats();
    let html = "", n = 0;
    cats.forEach((c) => {
      const list = visibleItems().filter((i) => i.cat === c.id && matches(i));
      if (!list.length) return;
      html += `<div class="cat-block" id="cat-${esc(c.id)}"><div class="cat-title"><h3>${esc(c.name)}</h3><span class="line"></span></div><div class="grid">${list.map((it) => cardHtml(it, n++)).join("")}</div></div>`;
    });
    $("#menuList").innerHTML = html || `<div class="empty">לא נמצאו מנות מתאימות. נסו חיפוש אחר 🙂</div>`;
    $("#featuredList").innerHTML = visibleItems().filter((i) => i.featured && i.available !== false).map(cardHtml).join("");
    $("#featured").hidden = !$("#featuredList").innerHTML;
  }

  // ---------- cart ----------
  const saveCart = () => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartUi(); };
  function cartLines() {
    return cart.map((l) => { const it = item(l.id); if (!it) return null; const up = it.price == null ? null : unitPrice(it, l.picks); return { ...l, it, up, total: up == null ? 0 : up * l.qty }; }).filter(Boolean);
  }
  function cartSubtotal() { return cartLines().reduce((s, l) => s + l.total, 0); }
  function updateCartUi() {
    const n = cart.reduce((s, l) => s + l.qty, 0);
    $("#cartCount").textContent = n; $("#cartBarCount").textContent = n; $("#cartBarTotal").textContent = money(cartSubtotal());
    $("#cartBar").classList.toggle("show", n > 0); document.body.classList.toggle("has-bar", n > 0);
  }
  function addToCart(id, qty, picks, note) {
    const key = id + "|" + JSON.stringify(picks || {}) + "|" + (note || "");
    const ex = cart.find((l) => l.key === key);
    if (ex) ex.qty += qty; else cart.push({ key, id, qty, picks: picks || {}, note: note || "" });
    saveCart();
    const b = $("#cartBtn"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
    toast("נוסף לסל ✓");
  }

  // ---------- overlay helpers ----------
  const ov = $("#ov");
  function openOv(html, cls) { ov.innerHTML = `<div class="${cls || "modal"}" role="dialog" aria-modal="true">${html}</div>`; ov.classList.add("open"); document.body.style.overflow = "hidden"; const first = ov.querySelector("input,select,button.btn"); if (first && window.innerWidth > 760) first.focus(); }
  function closeOv() { ov.classList.remove("open"); ov.innerHTML = ""; document.body.style.overflow = ""; }
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest("[data-close]")) closeOv(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ov.classList.contains("open")) closeOv(); });

  // ---------- item modal ----------
  function openItem(id, qty) {
    const it = item(id); if (!it) return;
    const pics = it.photos && it.photos.length ? it.photos : [];
    const soldOut = it.available === false;
    const optsHtml = (it.options || []).map((o, oi) => `<fieldset><legend>${esc(o.name)}${o.required ? " *" : ""}</legend>${o.choices.map((c, ci) =>
      `<label class="opt"><input type="${o.type === "multi" ? "checkbox" : "radio"}" name="o${oi}" value="${ci}" ${o.type !== "multi" && o.required && ci === 0 ? "checked" : ""}><span>${esc(c.label)}</span>${Number(c.extra) ? `<span class="ex">+${money(c.extra)}</span>` : ""}</label>`).join("")}</fieldset>`).join("");
    openOv(`<div class="modal-head"><h3>${esc(it.name)}</h3><button class="x" data-close aria-label="סגירה">×</button></div>
      <div class="modal-body">
        ${pics.length ? `<div class="item-gal">${pics.map((p) => `<img src="${esc(p)}" alt="${esc(it.name)}">`).join("")}</div>` : `<div class="card" style="box-shadow:none;margin-bottom:12px"><div class="ph">${photoHtml(it, true)}</div></div>`}
        <p style="margin-top:0">${esc(it.desc)}</p>
        <div class="meta" style="display:flex;gap:6px;flex-wrap:wrap">${it.unit ? `<span class="tag gold">${esc(it.unit)}</span>` : ""}${(it.tags || []).map((t) => TAGS[t] ? `<span class="tag ${TAGS[t].cls}">${TAGS[t].label}</span>` : "").join("")}</div>
        <form id="itemForm">${optsHtml}
          <label class="f" for="itemNote">בקשה מיוחדת להכנה (לא חובה)</label>
          <textarea class="in" id="itemNote" rows="2" maxlength="300" placeholder="למשל: בלי בצל, לחתוך לחצאים…"></textarea>
          ${it.price == null ? `<div class="note-box">למנה הזו אין מחיר קבוע בתפריט. אפשר להוסיף אותה להזמנה, והמחיר ייקבע מול מוריה בוואטסאפ.</div>` : ""}
          ${soldOut ? `<div class="note-box">המנה אזלה כרגע. אפשר לשאול בוואטסאפ מתי תחזור.</div>` : `<div class="add-row"><span class="qty"><button type="button" data-mq="1">+</button><span id="mQty">${qty || 1}</span><button type="button" data-mq="-1">−</button></span>
          <button class="btn btn-primary" type="submit" id="mAdd"></button></div>`}
        </form></div>`);
    const form = $("#itemForm");
    const read = () => { const picks = {}; (it.options || []).forEach((o, oi) => { const sel = [...form.querySelectorAll(`[name=o${oi}]:checked`)].map((x) => +x.value); if (sel.length) picks[oi] = o.type === "multi" ? sel : sel[0]; }); return picks; };
    const refresh = () => { const b = $("#mAdd"); if (!b) return; const q = +$("#mQty").textContent; b.textContent = it.price == null ? "הוספה להזמנה" : "הוספה לסל · " + money(unitPrice(it, read()) * q); };
    form.addEventListener("change", refresh);
    form.addEventListener("click", (e) => { const b = e.target.closest("[data-mq]"); if (!b) return; const el = $("#mQty"); el.textContent = Math.max(1, Math.min(99, +el.textContent + +b.dataset.mq)); refresh(); });
    form.addEventListener("submit", (e) => {
      e.preventDefault(); const picks = read();
      const missing = (it.options || []).find((o, oi) => o.required && picks[oi] == null);
      if (missing) { toast("יש לבחור " + missing.name); return; }
      addToCart(it.id, +$("#mQty").textContent, picks, $("#itemNote").value.trim()); closeOv();
    });
    refresh();
  }

  // ---------- cart drawer ----------
  function openCart() {
    const lines = cartLines();
    const body = lines.length ? lines.map((l, i) => `<div class="line">
        ${l.it.photos && l.it.photos.length ? `<img src="${esc(sm(l.it.photos[0]))}" alt="">` : `<div class="noimg">${esc(cat(l.it.cat).icon || "🍽️")}</div>`}
        <div class="info"><div class="nm">${esc(l.it.name)}</div>
          <div class="sub">${[l.it.unit, ...pickLabels(l.it, l.picks)].filter(Boolean).map(esc).join(" · ")}</div>
          <div class="sub">${l.up == null ? "מחיר לבירור" : money(l.up) + " ליח'"}</div>
          <input class="note" data-note="${i}" value="${esc(l.note)}" placeholder="בקשה מיוחדת…" maxlength="300">
          <div style="display:flex;align-items:center;gap:10px;margin-top:6px"><span class="qty"><button data-cq="${i}" data-d="1">+</button><span>${l.qty}</span><button data-cq="${i}" data-d="-1">−</button></span><button class="rm" data-rm="${i}">הסרה</button><b style="margin-inline-start:auto">${l.up == null ? "" : money(l.total)}</b></div>
        </div></div>`).join("") : `<div class="empty">הסל עדיין ריק.<br><br><button class="btn btn-primary" data-close data-go="#menu">לתפריט</button></div>`;
    openOv(`<div class="modal-head"><h3>סל הקניות</h3><button class="x" data-close aria-label="סגירה">×</button></div>
      <div class="modal-body" id="cartBody">${body}</div>
      ${lines.length ? `<div class="drawer-foot"><div class="totals"><span>סה"כ מנות</span><span class="grand">${money(cartSubtotal())}</span></div>
      ${lines.some((l) => l.up == null) ? `<div class="sub" style="font-size:13px;color:var(--ink2)">+ פריטים במחיר לבירור</div>` : ""}
      <div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-ghost" data-close>המשך קנייה</button><button class="btn btn-primary" style="flex:1" id="toCheckout">למעבר לתשלום</button></div></div>` : ""}`, "drawer");
    const box = ov.querySelector(".drawer");
    box.addEventListener("click", (e) => {
      const q = e.target.closest("[data-cq]"), rm = e.target.closest("[data-rm]");
      if (q) { const l = cart[+q.dataset.cq]; l.qty = Math.max(1, Math.min(99, l.qty + +q.dataset.d)); saveCart(); openCart(); }
      if (rm) { cart.splice(+rm.dataset.rm, 1); saveCart(); openCart(); }
      if (e.target.id === "toCheckout") openCheckout();
      const go = e.target.closest("[data-go]"); if (go) location.hash = go.dataset.go;
    });
    box.addEventListener("change", (e) => { const n = e.target.closest("[data-note]"); if (n) { cart[+n.dataset.note].note = n.value.trim(); saveCart(); } });
  }

  // ---------- checkout ----------
  const ck = { step: 1, name: "", phone: "", email: "", date: "", time: "", comments: "", fulfillment: "", city: "", street: "", house: "", apt: "", floor: "", instructions: "", pay: "" };
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const earliest = () => new Date(Date.now() + (Number(S.minLeadHours) || 0) * 3600e3);
  function slotsFor(dateStr) {
    if (!dateStr) return [];
    const d = new Date(dateStr + "T00:00:00"); const h = (S.hours || [])[d.getDay()];
    if (!h || h.closed || !h.open || !h.close) return [];
    const [oh, om] = h.open.split(":").map(Number), [chh, cm] = h.close.split(":").map(Number);
    const out = []; const min = earliest();
    for (let m = oh * 60 + om; m <= chh * 60 + cm; m += 30) {
      const t = new Date(d); t.setHours(Math.floor(m / 60), m % 60);
      if (t >= min) out.push(pad(Math.floor(m / 60)) + ":" + pad(m % 60));
    }
    return out;
  }
  const depositOn = () => !!(S.deposit && S.deposit.enabled && Number(S.deposit.percent) > 0);
  // With a deposit, only methods that can be paid in advance are offered (not "pay at pickup").
  const payMethods = () => Object.entries(S.payments || {}).filter(([k, p]) => p.enabled && !(depositOn() && k === "onPickup")).map(([k, p]) => ({ id: k, label: p.label || k }));

  function totals() {
    const sub = cartSubtotal();
    const dv = deliveryFee(S, ck.fulfillment, ck.city, sub);
    const total = sub + dv.fee;
    return { sub, fee: dv.fee, known: dv.known, total, area: dv.area, dep: depositFor(S, total) };
  }

  function stepHtml() {
    const s = ck.step;
    const head = `<div class="steps"><i class="on"></i><i class="${s >= 2 ? "on" : ""}"></i><i class="${s >= 3 ? "on" : ""}"></i></div>`;
    if (s === 1) {
      const minD = ymd(earliest());
      return head + `<h3>הפרטים שלך</h3>
        <label class="f" for="cName">שם מלא *</label><input class="in" id="cName" autocomplete="name" value="${esc(ck.name)}" required>
        <div class="row2"><div><label class="f" for="cPhone2">טלפון נייד *</label><input class="in" id="cPhone2" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="050-0000000" value="${esc(ck.phone)}"></div>
        <div><label class="f" for="cEmail">אימייל (לא חובה)</label><input class="in" id="cEmail" type="email" autocomplete="email" dir="ltr" value="${esc(ck.email)}"></div></div>
        <div class="row2"><div><label class="f" for="cDate">תאריך מבוקש *</label><input class="in" id="cDate" type="date" min="${minD}" value="${esc(ck.date)}"></div>
        <div><label class="f" for="cTime">שעה *</label><select class="in" id="cTime"></select></div></div>
        <div class="note-box">הזמנות מתקבלות לפחות ${Number(S.minLeadHours) || 0} שעות מראש, בשעות הפעילות.</div>
        <label class="f" for="cComments">הערות ובקשות מיוחדות</label><textarea class="in" id="cComments" rows="2" maxlength="600">${esc(ck.comments)}</textarea>
        <div id="ckErr" class="err-msg"></div>
        <div class="add-row"><button class="btn btn-primary" data-next>המשך</button></div>`;
    }
    if (s === 2) {
      const areas = S.deliveryAreas || [];
      const fp = S.fulfillment || { pickup: true, delivery: true };
      return head + `<h3>איך מקבלים את ההזמנה?</h3>
        <div class="seg">${fp.pickup ? `<label><input type="radio" name="ful" value="pickup" ${ck.fulfillment === "pickup" ? "checked" : ""}>🏠 איסוף עצמי</label>` : ""}${fp.delivery ? `<label><input type="radio" name="ful" value="delivery" ${ck.fulfillment === "delivery" ? "checked" : ""}>🚚 משלוח</label>` : ""}</div>
        <div id="fulBox"></div>
        <div id="ckErr" class="err-msg"></div>
        <div class="add-row"><button class="btn btn-ghost" data-back>חזרה</button><button class="btn btn-primary" data-next>המשך</button></div>`;
    }
    const t = totals(); const lines = cartLines();
    const pm = payMethods();
    return head + `<h3>סיכום ותשלום</h3>
      <div style="background:#fff;border-radius:14px;padding:6px 14px">${lines.map((l) => `<div class="line" style="padding:8px 0"><div class="info"><div class="nm">${l.qty} × ${esc(l.it.name)}</div><div class="sub">${[l.it.unit, ...pickLabels(l.it, l.picks), l.note && "✎ " + l.note].filter(Boolean).map(esc).join(" · ")}</div></div><b>${l.up == null ? "לבירור" : money(l.total)}</b></div>`).join("")}
      <div class="totals" style="padding:10px 0"><span>סכום מנות</span><span>${money(t.sub)}</span>
      ${ck.fulfillment === "delivery" ? `<span>משלוח${t.area ? " ל" + esc(t.area.city) : ""}</span><span>${t.known ? money(t.fee) : "לתיאום"}</span>` : ""}
      <span><b>סה"כ</b></span><span class="grand">${money(t.total)}</span></div></div>
      ${t.dep ? `<div class="deposit-box"><div><b>מקדמה לאישור ההזמנה (${t.dep.pct}%)</b><span class="grand">${money(t.dep.amount)}</span></div>
        <div><span>יתרה לתשלום באיסוף / במשלוח</span><b>${money(t.dep.balance)}</b></div>
        <small>${esc(S.deposit.note || "")}${lines.some((l) => l.up == null) || !t.known ? " המקדמה מחושבת לפי הסכום הידוע כרגע." : ""}</small></div>` : ""}
      <div style="font-size:15px;color:var(--ink2);margin-top:8px">${esc(ck.name)} · ${esc(ck.phone)} · ${ck.fulfillment === "delivery" ? "משלוח ל" + esc(ck.street + " " + ck.house + ", " + ck.city) : "איסוף עצמי"} · ${esc(ck.date.split("-").reverse().join("/"))} ${esc(ck.time)}</div>
      <h3 style="margin-top:18px">${t.dep ? "איך תשולם המקדמה?" : "אמצעי תשלום"}</h3>
      <div class="pay-list">${pm.map((p) => `<label><input type="radio" name="pay" value="${p.id}" ${ck.pay === p.id || pm.length === 1 ? "checked" : ""}> ${esc(p.label)}</label>`).join("") || `<div class="note-box">התשלום יתואם מול מוריה.</div>`}</div>
      ${pm.some((p) => p.id === "bit" || p.id === "paybox") ? `<div class="note-box">${t.dep ? "אחרי שליחת ההזמנה יופיעו פרטים להעברת המקדמה. ההזמנה מסומנת \"ממתין למקדמה\" עד שמוריה מאשרת שהכסף התקבל." : "ב-Bit / PayBox: אחרי שליחת ההזמנה יופיעו פרטים לתשלום. ההזמנה מסומנת \"ממתין לתשלום\" עד שמוריה מאשרת שהכסף התקבל."}</div>` : ""}
      <label class="opt" style="margin-top:8px"><input type="checkbox" id="cAgree"> <span>אני מאשר/ת שהפרטים נכונים, וידוע לי שההזמנה סופית רק אחרי אישור של מוריה${depositOn() ? " ותשלום המקדמה" : ""}</span></label>
      <div id="ckErr" class="err-msg"></div>
      <div class="add-row"><button class="btn btn-ghost" data-back>חזרה</button><button class="btn btn-primary" data-submit>שליחת ההזמנה</button></div>`;
  }

  function fulBox() {
    const box = $("#fulBox"); if (!box) return;
    if (ck.fulfillment === "pickup") {
      box.innerHTML = `<div class="note-box">${S.pickupAddress ? "📍 כתובת לאיסוף: <b>" + esc(S.pickupAddress) + "</b>" : "כתובת האיסוף תישלח אליך בוואטסאפ עם אישור ההזמנה."}<br>מועד האיסוף: ${esc(ck.date.split("-").reverse().join("/"))} בשעה ${esc(ck.time)}</div>`;
    } else if (ck.fulfillment === "delivery") {
      const areas = S.deliveryAreas || [];
      box.innerHTML = `<label class="f" for="cCity">עיר *</label>
        ${areas.length ? `<select class="in" id="cCity"><option value="">בחירת עיר…</option>${areas.map((a) => `<option ${ck.city === a.city ? "selected" : ""} value="${esc(a.city)}">${esc(a.city)} · ${a.fee == null || a.fee === "" ? "מחיר משלוח בתיאום" : "משלוח " + money(a.fee)}${a.freeFrom ? " (חינם מעל " + money(a.freeFrom) + ")" : ""}</option>`).join("")}${S.deliveryOnlyListed ? "" : `<option value="__other" ${ck.city && !areas.some((a) => a.city === ck.city) ? "selected" : ""}>עיר אחרת (בתיאום)</option>`}</select>
          ${S.deliveryOnlyListed ? `<div style="font-size:14px;color:var(--ink2);margin-top:4px">משלוחים לאזור הקריות, חיפה והצפון עד טבריה. העיר שלך לא ברשימה? אפשר לבחור איסוף עצמי מ${esc(S.city || "")}.</div>` : ""}
          <input class="in" id="cCityOther" style="margin-top:8px;${ck.city && !areas.some((a) => a.city === ck.city) ? "" : "display:none"}" placeholder="שם העיר" value="${esc(areas.some((a) => a.city === ck.city) ? "" : ck.city)}">`
          : `<input class="in" id="cCityOther" value="${esc(ck.city)}" placeholder="שם העיר"><div class="note-box">דמי המשלוח יתואמו מול מוריה לפי הכתובת.</div>`}
        <div class="row2"><div><label class="f" for="cStreet">רחוב *</label><input class="in" id="cStreet" autocomplete="address-line1" value="${esc(ck.street)}"></div><div><label class="f" for="cHouse">מס' בית *</label><input class="in" id="cHouse" inputmode="numeric" value="${esc(ck.house)}"></div></div>
        <div class="row2"><div><label class="f" for="cApt">דירה</label><input class="in" id="cApt" value="${esc(ck.apt)}"></div><div><label class="f" for="cFloor">קומה</label><input class="in" id="cFloor" value="${esc(ck.floor)}"></div></div>
        <label class="f" for="cInstr">הוראות למשלוח</label><input class="in" id="cInstr" value="${esc(ck.instructions)}" placeholder="קוד לבניין, להתקשר בהגעה…">`;
    } else box.innerHTML = "";
  }

  function readStep() {
    const v = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : undefined; };
    if (ck.step === 1) { Object.assign(ck, { name: v("cName"), phone: v("cPhone2"), email: v("cEmail"), date: v("cDate"), time: v("cTime") || "", comments: v("cComments") }); }
    if (ck.step === 2) {
      const sel = v("cCity"), other = v("cCityOther");
      ck.city = sel && sel !== "__other" ? sel : other || "";
      ["street", "house", "apt", "floor"].forEach((k) => { const x = v("c" + k[0].toUpperCase() + k.slice(1)); if (x !== undefined) ck[k] = x; });
      const ins = v("cInstr"); if (ins !== undefined) ck.instructions = ins;
    }
    if (ck.step === 3) { const p = ov.querySelector("[name=pay]:checked"); ck.pay = p ? p.value : ""; }
  }

  function validate() {
    const errs = [];
    if (ck.step === 1) {
      if (ck.name.length < 2) errs.push(["cName", "נא למלא שם מלא"]);
      if (!/^0?5\d{8}$/.test(ck.phone.replace(/[\s-]/g, "").replace(/^\+?972/, "0"))) errs.push(["cPhone2", "נא למלא מספר נייד ישראלי תקין"]);
      if (ck.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ck.email)) errs.push(["cEmail", "כתובת האימייל לא תקינה"]);
      if (!ck.date) errs.push(["cDate", "נא לבחור תאריך"]);
      else if (!slotsFor(ck.date).length) errs.push(["cDate", "אין שעות פנויות בתאריך הזה. נא לבחור יום אחר"]);
      else if (!ck.time) errs.push(["cTime", "נא לבחור שעה"]);
    }
    if (ck.step === 2) {
      if (!ck.fulfillment) errs.push(["", "נא לבחור איסוף עצמי או משלוח"]);
      if (ck.fulfillment === "delivery") {
        if (!ck.city) errs.push(["cCityOther", "נא למלא עיר"]);
        if (!ck.street) errs.push(["cStreet", "נא למלא רחוב"]);
        if (!ck.house) errs.push(["cHouse", "נא למלא מספר בית"]);
        const a = (S.deliveryAreas || []).find((x) => x.city === ck.city);
        if (ck.city && !a && S.deliveryOnlyListed && (S.deliveryAreas || []).length) errs.push(["cCity", "אין משלוחים לעיר הזו. אפשר לבחור איסוף עצמי"]);
        if (a && a.min && cartSubtotal() < Number(a.min)) errs.push(["", `מינימום הזמנה למשלוח ל${a.city}: ${money(a.min)}`]);
      }
    }
    if (ck.step === 3) {
      if (payMethods().length && !ck.pay) errs.push(["", "נא לבחור אמצעי תשלום"]);
      if (!$("#cAgree").checked) errs.push(["", "נא לאשר את פרטי ההזמנה"]);
    }
    ov.querySelectorAll(".in.err").forEach((x) => x.classList.remove("err"));
    errs.forEach(([id]) => id && document.getElementById(id) && document.getElementById(id).classList.add("err"));
    $("#ckErr").textContent = errs.map((e) => e[1]).join(" · ");
    return !errs.length;
  }

  function openCheckout() {
    if (!cart.length) return;
    openOv(`<div class="modal-head"><h3>השלמת הזמנה</h3><button class="x" data-close aria-label="סגירה">×</button></div><div class="modal-body" id="ckBody"></div>`);
    drawStep();
  }
  function drawStep() {
    $("#ckBody").innerHTML = stepHtml();
    ov.querySelector(".modal").scrollTop = 0;
    if (ck.step === 1) {
      const fill = () => { const sl = slotsFor($("#cDate").value); $("#cTime").innerHTML = sl.length ? `<option value="">בחירה…</option>` + sl.map((t) => `<option ${t === ck.time ? "selected" : ""}>${t}</option>`).join("") : `<option value="">אין שעות ביום זה</option>`; };
      $("#cDate").addEventListener("change", fill); fill();
    }
    if (ck.step === 2) {
      fulBox();
      $("#ckBody").addEventListener("change", (e) => {
        if (e.target.name === "ful") { readStep(); ck.fulfillment = e.target.value; fulBox(); }
        if (e.target.id === "cCity") { $("#cCityOther").style.display = e.target.value === "__other" ? "" : "none"; }
      });
    }
  }
  ov.addEventListener("click", async (e) => {
    if (e.target.closest("[data-next]")) { readStep(); if (validate()) { ck.step++; drawStep(); } }
    if (e.target.closest("[data-back]")) { readStep(); ck.step--; drawStep(); }
    if (e.target.closest("[data-submit]")) { readStep(); if (validate()) submitOrder(e.target.closest("[data-submit]")); }
    if (e.target.closest(".lightbox")) closeOv();
    const cp = e.target.closest("[data-copy]");
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copy); toast("המספר הועתק ✓"); } catch (err) { toast(cp.dataset.copy); } }
  });

  async function submitOrder(btn) {
    btn.disabled = true; btn.textContent = "שולח…";
    const t = totals(); const lines = cartLines();
    const payId = ck.pay;
    const pay = (S.payments || {})[payId] || { label: "בתיאום" };
    const payload = {
      customer: { name: ck.name, phone: ck.phone, email: ck.email },
      lines: lines.map((l) => ({ id: l.id, qty: l.qty, picks: l.picks, note: l.note })),
      fulfillment: ck.fulfillment, date: ck.date, time: ck.time, comments: ck.comments, payment: ck.pay || "coordinate",
      address: ck.fulfillment === "delivery" ? { city: ck.city, street: ck.street, house: ck.house, apt: ck.apt, floor: ck.floor, instructions: ck.instructions } : null
    };
    let server = null;
    try { server = await window.Store.createOrder(payload); }
    catch (err) { $("#ckErr").textContent = "שליחת ההזמנה לשרת נכשלה: " + (err.message || err) + ". אפשר לנסות שוב או לשלוח בוואטסאפ."; btn.disabled = false; btn.textContent = "שליחת ההזמנה"; if (window.Store.cloud) return; }
    const order = {
      number: server ? server.number : orderNumber(),
      customer: payload.customer,
      lines: lines.map((l) => ({ name: l.it.name, unit: l.it.unit, qty: l.qty, price: l.up, lineTotal: l.total, options: pickLabels(l.it, l.picks), note: l.note })),
      subtotal: server ? server.subtotal : t.sub, deliveryFee: server ? server.delivery_fee : t.fee, deliveryKnown: server ? server.delivery_known : t.known,
      total: server ? server.total : t.total, hasUnpriced: lines.some((l) => l.up == null),
      deposit: server ? server.deposit : t.dep,
      paymentLabel: pay.label, paymentStatus: server ? server.payment_status : t.dep ? "deposit_pending" : payId === "onPickup" ? "on_delivery" : "pending",
      fulfillment: ck.fulfillment, address: payload.address, dateText: ck.date.split("-").reverse().join("/"), time: ck.time, comments: ck.comments, created: new Date().toISOString(), status: "new"
    };
    if (!server) window.Store.saveLocalOrder(order);
    const text = orderText(order);
    const payLink = server && server.payment_url ? server.payment_url : pay.link;
    cart = []; saveCart();
    Object.assign(ck, { step: 1, comments: "", pay: "" });
    const payFirst = !!order.deposit; // deposit must be paid by Bit before the order is sent
    const paidLine = order.deposit ? "\n\n✅ *הלקוח/ה מאשר/ת שהעביר/ה מקדמה של " + money(order.deposit.amount) + " ב-" + pay.label + "* (יש לוודא קבלה לפני הכנה)" : "";
    const waBtn = (label) => `<a class="btn btn-wa ${payFirst ? "locked" : ""}" id="waSend" style="width:100%;font-size:18px;padding:15px" href="${esc(waLink(S.whatsapp, text + (payFirst ? paidLine : "")))}" target="_blank" rel="noopener" ${payFirst ? 'aria-disabled="true" tabindex="-1"' : ""}>${label}</a>`;
    openOv(`<div class="modal-head"><h3>${payFirst ? "עוד שני צעדים קטנים" : "ההזמנה התקבלה"}</h3><button class="x" data-close aria-label="סגירה">×</button></div>
      <div class="modal-body success">${payFirst ? "" : '<div class="ok">✓</div>'}
      <h3>תודה ${esc(order.customer.name)}!</h3>
      <p>מספר ההזמנה: <b dir="ltr">${esc(order.number)}</b><br>סה"כ: <b>${money(order.total)}</b></p>
      ${payFirst ? `
      <div class="deposit-box" style="text-align:start"><div><b>שלב 1: תשלום מקדמה ב-${esc(pay.label)}</b><span class="grand">${money(order.deposit.amount)}</span></div>
        ${payId === "bit" && S.deposit.bitPhone && !pay.link ? `<div>להעביר ב-Bit למספר <b dir="ltr">${esc(S.deposit.bitPhone)}</b> <button class="btn btn-ghost btn-sm" data-copy="${esc(S.deposit.bitPhone)}">העתקה</button></div>` : ""}
        ${payLink ? `<a class="btn btn-gold btn-sm" href="${esc(payLink)}" target="_blank" rel="noopener">לתשלום ב-${esc(pay.label)}</a>` : ""}
        <small>בהערה של ההעברה נא לכתוב את מספר ההזמנה <b dir="ltr">${esc(order.number)}</b>. היתרה (${money(order.deposit.balance)}) משולמת באיסוף / במשלוח.</small>
        <label class="opt" style="margin-top:4px"><input type="checkbox" id="paidChk"> <b>העברתי ${money(order.deposit.amount)} ב-${esc(pay.label)}</b></label></div>
      <p style="margin:14px 0 6px"><b>שלב 2:</b> שליחת ההזמנה למוריה בוואטסאפ</p>
      ${waBtn("שליחת ההזמנה בוואטסאפ")}
      <p style="font-size:14px;color:var(--ink2)">${esc(S.deposit.note || "")} ההזמנה תיכנס להכנה רק אחרי שמוריה תראה את התשלום.</p>`
      : `${server && server.whatsapp_sent ? `<p>ההזמנה נשלחה אוטומטית למוריה. היא תאשר אותה מולך בוואטסאפ.</p>` : `<p><b>שלב אחרון:</b> לחיצה על הכפתור תפתח וואטסאפ עם ההזמנה מוכנה. רק לשלוח ✓</p>`}
      ${waBtn(server && server.whatsapp_sent ? "שליחת הודעה למוריה" : "שליחת ההזמנה בוואטסאפ")}
      ${payLink && payId !== "onPickup" ? `<a class="btn btn-gold" style="width:100%;margin-top:10px" href="${esc(payLink)}" target="_blank" rel="noopener">לתשלום ב-${esc(pay.label)}</a><p style="font-size:14px;color:var(--ink2)">התשלום מסומן כ"ממתין" עד לאישור.</p>` : ""}`}
      <button class="btn btn-ghost" style="margin-top:10px" data-close>חזרה לאתר</button></div>`);
    const chk = document.getElementById("paidChk");
    if (chk) chk.addEventListener("change", () => { const b = document.getElementById("waSend"); b.classList.toggle("locked", !chk.checked); b.setAttribute("aria-disabled", String(!chk.checked)); b.tabIndex = chk.checked ? 0 : -1; });
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const t = e.target;
    const tile = t.closest("[data-cat]"); if (tile) { f.cat = tile.dataset.cat; renderCats(); renderMenu(); $("#menu").scrollIntoView(); return; }
    const chip = t.closest("[data-chip]"); if (chip) { f.cat = chip.dataset.chip; renderCats(); renderMenu(); return; }
    const diet = t.closest("[data-diet]"); if (diet) { f.diet = f.diet === diet.dataset.diet ? null : diet.dataset.diet; renderCats(); renderMenu(); return; }
    const q = t.closest(".card [data-q]"); if (q) { const s = q.parentElement.querySelector("span"); s.textContent = Math.max(1, Math.min(99, +s.textContent + +q.dataset.q)); return; }
    const add = t.closest("[data-add]"); if (add) {
      const it = item(add.dataset.add); const qty = +(add.parentElement.querySelector(".qty span") || { textContent: 1 }).textContent;
      if ((it.options && it.options.length) || it.price == null) openItem(it.id, qty); else { addToCart(it.id, qty, {}, ""); add.parentElement.querySelector(".qty span").textContent = 1; }
      return;
    }
    const op = t.closest("[data-open]"); if (op) { openItem(op.dataset.open); return; }
    if (t.closest("#cartBtn") || t.closest("#cartBarBtn")) { openCart(); return; }
    if (t.closest("#menuPrint")) { openOv(`<div class="lightbox"><img src="img/menu/menu-full.webp" alt="התפריט המודפס של מטעמי הרוש"></div>`, "lightbox-wrap"); return; }
    const g = t.closest("#galleryList img"); if (g) { openOv(`<div class="lightbox"><img src="${esc(g.dataset.full)}" alt="${esc(g.alt)}"></div>`, "lightbox-wrap"); }
  });
  let st; $("#search").addEventListener("input", (e) => { clearTimeout(st); st = setTimeout(() => { f.q = e.target.value.trim(); renderMenu(); }, 150); });

  // ---------- start ----------
  (async function init() {
    D = await window.Store.load(); S = D.settings;
    try { cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]").filter((l) => item(l.id)); } catch (e) { cart = []; }
    document.addEventListener("pointerdown", (e) => {
      const b = e.target.closest("button,.btn,.chip"); if (!b) return;
      const cs = getComputedStyle(b); if (cs.position === "static") b.style.position = "relative"; if (cs.overflow === "visible") b.style.overflow = "hidden";
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), w = document.createElement("span");
      w.className = "ripple"; w.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      b.appendChild(w); setTimeout(() => w.remove(), 520);
    });
    applySettings(); renderCats(); renderMenu(); updateCartUi();
    if (S.previewMode) document.body.insertAdjacentHTML("afterbegin", `<div class="preview-bar">🚧 האתר בבנייה – זו גרסת תצוגה. נא לא לבצע הזמנות אמיתיות</div>`);
  })();
})();
