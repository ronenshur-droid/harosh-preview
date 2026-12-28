// Helpers used by both the shop and the dashboard.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "₪" + (Math.round(n * 100) / 100).toLocaleString("he-IL");

  // Unit price for an item with the chosen options. `picks` = { optionIndex: choiceIndex | [choiceIndex] }
  function unitPrice(item, picks) {
    let p = Number(item.price) || 0;
    (item.options || []).forEach((opt, i) => {
      const v = picks && picks[i];
      const arr = Array.isArray(v) ? v : v == null ? [] : [v];
      arr.forEach((ci) => { const ch = opt.choices[ci]; if (ch) p += Number(ch.extra) || 0; });
    });
    return p;
  }

  function pickLabels(item, picks) {
    const out = [];
    (item.options || []).forEach((opt, i) => {
      const v = picks && picks[i];
      const arr = Array.isArray(v) ? v : v == null ? [] : [v];
      const labels = arr.map((ci) => opt.choices[ci] && opt.choices[ci].label).filter(Boolean);
      if (labels.length) out.push(opt.name + ": " + labels.join(", "));
    });
    return out;
  }

  function deliveryFee(settings, fulfillment, city, subtotal) {
    if (fulfillment !== "delivery") return { fee: 0, known: true };
    const a = (settings.deliveryAreas || []).find((x) => x.city === city);
    if (!a) return { fee: 0, known: false };
    if (a.fee == null || a.fee === "") return { fee: 0, known: false, area: a };
    if (a.freeFrom && subtotal >= Number(a.freeFrom)) return { fee: 0, known: true, area: a };
    return { fee: Number(a.fee) || 0, known: true, area: a };
  }

  // Deposit (מקדמה): a share of the known total, rounded up to a whole shekel.
  function depositFor(settings, total) {
    const d = settings.deposit || {};
    const pct = Number(d.percent) || 0;
    if (!d.enabled || pct <= 0 || !(total > 0)) return null;
    const amount = Math.min(total, Math.ceil((total * pct) / 100));
    return { pct, amount, balance: total - amount };
  }

  function orderNumber() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return "HR" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  const PAY_STATUS = { deposit_pending: "ממתין למקדמה", deposit_paid: "מקדמה התקבלה", pending: "ממתין לתשלום", on_delivery: "תשלום באיסוף/משלוח", paid: "שולם (אושר ע\"י חברת הסליקה)", failed: "התשלום נכשל" };
  const ORDER_STATUS = { new: "חדשה", confirmed: "אושרה", preparing: "בהכנה", ready: "מוכנה", delivered: "נמסרה", cancelled: "בוטלה" };

  // The Hebrew WhatsApp text for an order (same format the server sends).
  function orderText(o) {
    const L = [];
    L.push("🧺 *הזמנה חדשה – מטעמי הרוש*");
    L.push("מס' הזמנה: *" + o.number + "*");
    L.push("");
    L.push("👤 " + o.customer.name + " | " + o.customer.phone + (o.customer.email ? " | " + o.customer.email : ""));
    L.push("");
    L.push("*המנות:*");
    o.lines.forEach((l) => {
      L.push("• " + l.qty + " × " + l.name + (l.unit ? " (" + l.unit + ")" : "") + (l.price == null ? " – מחיר לבירור" : " – " + money(l.lineTotal)));
      (l.options || []).forEach((t) => L.push("   ◦ " + t));
      if (l.note) L.push("   ✎ " + l.note);
    });
    L.push("");
    L.push("סכום מנות: " + money(o.subtotal));
    if (o.fulfillment === "delivery") L.push("משלוח: " + (o.deliveryKnown ? money(o.deliveryFee) : "לתיאום"));
    L.push("*סה\"כ לתשלום: " + money(o.total) + "*" + (o.hasUnpriced ? " (+ פריטים במחיר לבירור)" : ""));
    if (o.deposit) L.push("💰 *מקדמה " + o.deposit.pct + "%: " + money(o.deposit.amount) + "* | יתרה באיסוף/משלוח: " + money(o.deposit.balance));
    L.push("תשלום: " + o.paymentLabel + " | סטטוס: " + (PAY_STATUS[o.paymentStatus] || o.paymentStatus));
    L.push("");
    if (o.fulfillment === "delivery") {
      const a = o.address;
      L.push("🚚 *משלוח*: " + a.street + " " + a.house + (a.apt ? ", דירה " + a.apt : "") + (a.floor ? ", קומה " + a.floor : "") + ", " + a.city);
      if (a.instructions) L.push("הוראות למשלוח: " + a.instructions);
    } else {
      L.push("🏠 *איסוף עצמי*");
    }
    L.push("📅 מועד מבוקש: " + o.dateText + " בשעה " + o.time);
    if (o.comments) { L.push(""); L.push("הערות: " + o.comments); }
    return L.join("\n");
  }

  const waLink = (phone, text) => "https://wa.me/" + String(phone).replace(/\D/g, "") + (text ? "?text=" + encodeURIComponent(text) : "");

  window.Shared = { esc, money, unitPrice, pickLabels, deliveryFee, orderNumber, orderText, waLink, depositFor, PAY_STATUS, ORDER_STATUS };
})();
