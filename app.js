(function () {
  var PIN = "1234";
  var LOW = 3;
  var COD_FEE = 20;
  var WA_NUM = "916307610678";
  var UPI_ID = "6307610678@okbizaxis";
  var PAYEE = "SAURABH GROCERY STORE";

  var items = [];
  var orders = [];
  var cart = [];
  var mode = "Retail";
  var lastWa = "";
  var lastAmt = 0;

  try {
    var d1 = localStorage.getItem("sgs_step1_items");
    if (d1) items = JSON.parse(d1) || [];
  } catch (e) {
    items = [];
  }

  try {
    var d2 = localStorage.getItem("sgs_step3_orders");
    if (d2) orders = JSON.parse(d2) || [];
  } catch (e) {
    orders = [];
  }

  function saveI() {
    try { localStorage.setItem("sgs_step1_items", JSON.stringify(items)); } catch (e) {}
  }

  function saveO() {
    try { localStorage.setItem("sgs_step3_orders", JSON.stringify(orders)); } catch (e) {}
  }

  function packText(it) {
    return (it.packSize || 1) + " " + (it.unit || "pcs");
  }

  function priceOf(it) {
    var r = Number(it.retailPrice || 50);
    var w = Number(it.wholesalePrice || r);
    return mode === "Wholesale" ? w : r;
  }

  function selectedType() {
    var el = document.getElementById("pickupOrDelivery");
    return el ? el.value : "Store Pickup";
  }

  function getCodFeeForType(tp, subtotal) {
    if (!subtotal || subtotal <= 0) return 0;
    return tp === "Cash on Delivery" ? COD_FEE : 0;
  }

  function cartSum() {
    var s = 0;
    for (var i = 0; i < cart.length; i++) {
      var it = items[cart[i].idx];
      if (it) s += priceOf(it) * cart[i].qty;
    }
    return s;
  }

  function grandTotal() {
    var sub = cartSum();
    return sub + getCodFeeForType(selectedType(), sub);
  }

  function payUpi(amt) {
    var n = Number(amt || 0);
    if (!n || n <= 0) {
      alert("Pehle cart mein item add karein ya order place karein.");
      return;
    }
    var u = "upi://pay?pa=" + encodeURIComponent(UPI_ID) +
      "&pn=" + encodeURIComponent(PAYEE) +
      "&am=" + encodeURIComponent(n.toFixed(2)) +
      "&cu=INR";
    window.location.href = u;
  }

  function setUpiText() {
    var el = document.getElementById("upiIdDisplay");
    if (el) el.textContent = UPI_ID;
  }

  function updateStats() {
    var el = document.getElementById("itemCounter");
    if (el) {
      el.textContent = "Saved Stock Items: " + items.length + " • Total Orders: " + orders.length;
    }
  }

  function changeMode(m) {
    mode = m;
    cart = [];
    var rb = document.getElementById("retailModeBtn");
    var wb = document.getElementById("wholesaleModeBtn");
    var nt = document.getElementById("modeNote");
    if (mode === "Retail") {
      if (rb) rb.className = "mode-btn mode-active";
      if (wb) wb.className = "mode-btn mode-inactive";
      if (nt) nt.textContent = "Retail Mode: Ghar baithe order karein ya store pickup chunein.";
    } else {
      if (wb) wb.className = "mode-btn mode-active";
      if (rb) rb.className = "mode-btn mode-inactive";
      if (nt) nt.textContent = "Wholesale Mode: Bulk/retailer rate ke saath order karein.";
    }
    renderHome();
    renderCart();
  }

  function renderHome() {
    updateStats();
    var box = document.getElementById("shopItemsList");
    if (!box) return;

    if (!items.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi stock item nahi hai. Restore Backup karein ya Login (1234) se item add karein.</p>';
      return;
    }

    var rateTitle = mode === "Wholesale" ? "Wholesale Rate" : "Retail Rate";
    var h = "";
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var q = Number(it.qty || 0);
      var pr = priceOf(it);
      var dis = q <= 0 ? " disabled " : " ";
      var st = q <= 0 ? "background:#fee2e2;color:#dc2626;" : "background:#111827;color:#ffffff;";
      var bt = q <= 0 ? "Out" : "Add ₹" + pr;

      h += '<div class="item-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">';
      h += "<div>";
      h += '<div style="font-weight:700;font-size:14px;">' + it.name + ' <span style="color:#d97706;">(' + packText(it) + ")</span></div>";
      h += '<div style="font-size:12px;color:#4b5563;margin-top:3px;">Stock: <b>' + q + "</b> • " + rateTitle + ": <b>₹" + pr + "</b></div>";
      h += "</div>";
      h += '<button type="button" data-i="' + i + '"' + dis + 'class="s-add" style="border:0;border-radius:10px;padding:9px 14px;font-size:12px;font-weight:700;cursor:pointer;' + st + '">' + bt + "</button>";
      h += "</div>";
    }
    box.innerHTML = h;

    var bs = document.querySelectorAll(".s-add");
    for (var j = 0; j < bs.length; j++) {
      bs[j].addEventListener("click", function () {
        addCart(Number(this.getAttribute("data-i")));
      });
    }
  }

  function addCart(idx) {
    var it = items[idx];
    if (!it || Number(it.qty || 0) <= 0) return;

    var found = -1;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].idx === idx) { found = i; break; }
    }

    var nextQ = (found !== -1 ? cart[found].qty : 0) + 1;
    if (nextQ > Number(it.qty || 0)) {
      alert("Available stock se zyada quantity nahi le sakte.");
      return;
    }

    if (found !== -1) cart[found].qty = nextQ;
    else cart.push({ idx: idx, qty: 1 });
    renderCart();
  }

  function renderCart() {
    var box = document.getElementById("cartBox");
    var tot = document.getElementById("totalAmountText");
    var ub = document.getElementById("upiPayBtn");
    var codRow = document.getElementById("codFeeRow");
    var codTxt = document.getElementById("codFeeText");
    if (!box) return;

    if (!cart.length) {
      box.innerHTML = '<p style="margin:0;color:#6b7280;">Cart khaali hai. Upar se item add karein.</p>';
      if (codRow) codRow.classList.add("hidden");
      if (tot) tot.textContent = "₹0";
      if (ub) ub.textContent = "Pay via UPI App";
      return;
    }

    var sum = 0;
    var h = "";
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var it = items[c.idx];
      if (!it) continue;
      var line = priceOf(it) * c.qty;
      sum += line;
      h += '<div style="border:1px solid #e5e7eb;border-radius:10px;padding:9px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;background:#f9fafb;">';
      h += '<span style="font-weight:600;">' + it.name + " (" + packText(it) + ") × " + c.qty + "</span>";
      h += "<b>₹" + line + "</b></div>";
    }
    box.innerHTML = h;

    var fee = getCodFeeForType(selectedType(), sum);
    var finalSum = sum + fee;

    if (codRow) {
      if (fee > 0) {
        codRow.classList.remove("hidden");
        if (codTxt) codTxt.textContent = "+₹" + fee;
      } else {
        codRow.classList.add("hidden");
      }
    }

    if (tot) tot.textContent = "₹" + finalSum;
    if (ub) ub.textContent = "Pay ₹" + finalSum + " via UPI App";
  }

  function sendWa() {
    if (!lastWa) return;
    window.open("https://wa.me/" + WA_NUM + "?text=" + encodeURIComponent(lastWa), "_blank");
  }

  function makeOrder() {
    var nm = document.getElementById("custName").value.trim();
    var ph = document.getElementById("custPhone").value.trim();
    var tp = selectedType();
    var mb = document.getElementById("orderMsg");

    if (!cart.length) { alert("Pehle cart mein item add karein."); return; }
    if (!nm || ph.length < 10) { alert("Name aur 10-digit phone number daalein."); return; }

    var sum = 0;
    var parts = [];
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var it = items[c.idx];
      if (!it) continue;
      sum += priceOf(it) * c.qty;
      it.qty = Math.max(0, Number(it.qty || 0) - c.qty);
      parts.push(it.name + " (" + packText(it) + ") ×" + c.qty);
    }

    var fee = getCodFeeForType(tp, sum);
    var finalSum = sum + fee;

    lastAmt = finalSum;
    var tm = new Date().toLocaleString();
    orders.unshift({
      id: Date.now(),
      mode: mode,
      type: tp,
      name: nm,
      phone: ph,
      itemsSummary: parts.join(", "),
      subtotal: sum,
      codFee: fee,
      total: finalSum,
      status: "Pending",
      time: tm
    });

    lastWa = "*SAURABH GROCERY STORE - ORDER*\n" +
      "Mode: " + mode + " (" + tp + ")\n" +
      "Name: " + nm + "\n" +
      "Phone: " + ph + "\n" +
      "Items: " + parts.join(", ") + "\n" +
      "Subtotal: ₹" + sum + "\n" +
      (fee > 0 ? "COD Fee: ₹" + fee + "\n" : "") +
      "Total: ₹" + finalSum + "\n" +
      "UPI ID: " + UPI_ID + "\n" +
      "Time: " + tm;

    saveI();
    saveO();
    cart = [];
    document.getElementById("custName").value = "";
    document.getElementById("custPhone").value = "";

    if (mb) {
      mb.classList.remove("hidden");
      mb.innerHTML =
        "<div><b>Order Confirm!</b> (" + mode + " • " + tp + (fee > 0 ? " • COD Fee +₹" + fee : "") + ") — Total: <b>₹" + finalSum + "</b> for " + nm + " (" + ph + ").</div>" +
        '<button type="button" id="mUpi" style="margin-top:10px;width:100%;background:#0284c7;color:#ffffff;border:0;border-radius:10px;padding:10px;font-size:12px;font-weight:700;cursor:pointer;">Pay ₹' + finalSum + " via UPI</button>" +
        '<button type="button" id="mWa" style="margin-top:8px;width:100%;background:#16a34a;color:#ffffff;border:0;border-radius:10px;padding:10px;font-size:12px;font-weight:700;cursor:pointer;">Share Order on WhatsApp (6307610678)</button>';
      var u1 = document.getElementById("mUpi");
      if (u1) u1.addEventListener("click", function () { payUpi(lastAmt); });
      var w1 = document.getElementById("mWa");
      if (w1) w1.addEventListener("click", sendWa);
    }

    renderHome();
    renderCart();
  }

  function renderLow() {
    var box = document.getElementById("lowStockBox");
    if (!box) return;
    var low = [];
    for (var i = 0; i < items.length; i++) {
      var q = Number(items[i].qty || 0);
      if (q <= LOW) low.push({ it: items[i], q: q });
    }
    if (!low.length) {
      box.innerHTML = '<div style="color:#065f46;font-weight:600;">Sabhi items ka stock safe hai (3 se zyada).</div>';
      return;
    }
    var h = "";
    for (var j = 0; j < low.length; j++) {
      var tag = low[j].q === 0 ? "OUT OF STOCK" : "LOW STOCK";
      h += '<div style="color:#991b1b;margin-top:3px;">• <b>' + low[j].it.name + " (" + packText(low[j].it) + ")</b> — <b>" + low[j].q + "</b> left [" + tag + "]</div>";
    }
    box.innerHTML = h;
  }

  function setStatus(idx, st) {
    if (!orders[idx]) return;
    orders[idx].status = st;
    saveO();
    renderOrders();
  }

  function renderOrders() {
    var box = document.getElementById("ordersListBox");
    if (!box) return;
    if (!orders.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi order save nahi hai.</p>';
      return;
    }
    var h = "";
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var st = o.status || "Pending";
      var feeInfo = Number(o.codFee || 0) > 0 ? " • COD: +₹" + Number(o.codFee) : "";
      var bg = st === "Completed" ? "background:#dcfce7;color:#166534;"
        : st === "Cancelled" ? "background:#fee2e2;color:#991b1b;"
        : st === "Packed" ? "background:#fef3c7;color:#92400e;"
        : "background:#e5e7eb;color:#1f2937;";
      h += '<div class="item-card" style="background:#f9fafb;font-size:12px;">';
      h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">';
      h += "<div>";
      h += '<div style="font-weight:700;font-size:13px;">' + o.name + " (" + o.phone + ")</div>";
      h += '<div style="color:#4b5563;margin-top:2px;">' + o.mode + " • " + o.type + feeInfo + "</div>";
      h += '<div style="color:#374151;margin-top:3px;">' + o.itemsSummary + "</div>";
      h += '<div style="font-size:11px;color:#9ca3af;margin-top:3px;">' + o.time + "</div>";
      h += "</div>";
      h += '<div style="text-align:right;"><div style="font-weight:800;color:#059669;font-size:13px;">₹' + o.total + "</div>";
      h += '<span style="display:inline-block;margin-top:4px;font-size:10px;padding:3px 8px;border-radius:8px;font-weight:700;' + bg + '">' + st + "</span></div></div>";
      h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid #e5e7eb;">';
      h += '<button type="button" data-o="' + i + '" data-s="Packed" class="o-st btn-edit">Packed</button>';
      h += '<button type="button" data-o="' + i + '" data-s="Completed" class="o-st btn-edit">Completed</button>';
      h += '<button type="button" data-o="' + i + '" data-s="Cancelled" class="o-st btn-delete">Cancel</button>';
      h += "</div></div>";
    }
    box.innerHTML = h;
    var bs = document.querySelectorAll(".o-st");
    for (var k = 0; k < bs.length; k++) {
      bs[k].addEventListener("click", function () {
        setStatus(Number(this.getAttribute("data-o")), this.getAttribute("data-s"));
      });
    }
  }

  function renderStock() {
    updateStats();
    renderLow();
    var el = document.getElementById("stockList");
    if (!el) return;

    if (!items.length) {
      el.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi item add nahi hai. Upar se add karein ya Restore Backup dabayein.</p>';
    } else {
      var h = "";
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var q = Number(it.qty || 0);
        var rp = Number(it.retailPrice || 50);
        var wp = Number(it.wholesalePrice || rp);
        var lt = q <= LOW ? ' <span style="color:#dc2626;font-weight:700;">(Low)</span>' : "";
        h += '<div class="item-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">';
        h += "<div>";
        h += '<div style="font-weight:700;font-size:14px;">' + it.name + ' <span style="color:#d97706;">(' + packText(it) + ")</span>" + lt + "</div>";
        h += '<div style="font-size:12px;color:#4b5563;margin-top:3px;">Stock: <b>' + q + "</b> • Retail: ₹" + rp + " • Wholesale: ₹" + wp + "</div>";
        h += "</div>";
        h += '<div style="display:flex;gap:8px;">';
        h += '<button type="button" data-i="' + i + '" data-d="-1" class="q-st step-btn">-</button>';
        h += '<button type="button" data-i="' + i + '" data-d="1" class="q-st step-btn">+</button>';
        h += "</div></div>";
        h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid #f3f4f6;">';
        h += '<button type="button" data-i="' + i + '" class="i-ed btn-edit">Edit</button>';
        h += '<button type="button" data-i="' + i + '" class="i-dl btn-delete">Delete</button>';
        h += "</div></div>";
      }
      el.innerHTML = h;

      var qb = document.querySelectorAll(".q-st");
      for (var j = 0; j < qb.length; j++) {
        qb[j].addEventListener("click", function () {
          var idx = Number(this.getAttribute("data-i"));
          var d = Number(this.getAttribute("data-d"));
          if (items[idx]) {
            items[idx].qty = Math.max(0, Number(items[idx].qty || 0) + d);
            saveI();
            renderStock();
          }
        });
      }
      var eb = document.querySelectorAll(".i-ed");
      for (var k = 0; k < eb.length; k++) {
        eb[k].addEventListener("click", function () { editItem(Number(this.getAttribute("data-i"))); });
      }
      var db = document.querySelectorAll(".i-dl");
      for (var m = 0; m < db.length; m++) {
        db[m].addEventListener("click", function () { delItem(Number(this.getAttribute("data-i"))); });
      }
    }
    renderOrders();
  }

  function editItem(idx) {
    var c = items[idx];
    if (!c) return;
    var n = prompt("Item ka naam:", c.name);
    if (n === null || !n.trim()) return;
    var p = Number(prompt("Pack size:", c.packSize || 1));
    if (isNaN(p) || p <= 0) return;
    var u = prompt("Unit (kg, g, L, mL, pcs, pack, crate, dozen):", c.unit || "pcs");
    if (u === null) return;
    var q = Number(prompt("Stock quantity:", Number(c.qty || 0)));
    if (isNaN(q) || q < 0) return;
    var r = Number(prompt("Retail price ₹:", Number(c.retailPrice || 50)));
    var w = Number(prompt("Wholesale price ₹:", Number(c.wholesalePrice || r)));

    items[idx] = {
      name: n.trim(),
      packSize: p,
      unit: u.trim() || "pcs",
      qty: q,
      retailPrice: isNaN(r) ? 50 : r,
      wholesalePrice: isNaN(w) ? 50 : w
    };
    saveI();
    renderStock();
  }

  function delItem(idx) {
    if (!items[idx]) return;
    if (!confirm('Kya aap "' + items[idx].name + '" ko delete karna chahte hain?')) return;
    items.splice(idx, 1);
    saveI();
    renderStock();
  }

  function expJson() {
    var blob = new Blob([JSON.stringify({ items: items, orders: orders, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "saurabh-grocery-store-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function impJson(ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var p = JSON.parse(rd.result);
        if (p && p.items) { items = p.items; saveI(); }
        if (p && p.orders) { orders = p.orders; saveO(); }
        renderStock();
        renderHome();
        renderCart();
        alert("Backup restore ho gaya!");
      } catch (e) {
        alert("Invalid JSON backup file.");
      }
    };
    rd.readAsText(f);
  }

  function showPin() {
    document.getElementById("homeBox").classList.add("hidden");
    document.getElementById("buyerModeBar").classList.add("hidden");
    document.getElementById("stockPanel").classList.add("hidden");
    document.getElementById("pinBox").classList.remove("hidden");
    var inp = document.getElementById("pinInput");
    inp.value = "";
    inp.focus();
  }

  function showHome() {
    document.getElementById("pinBox").classList.add("hidden");
    document.getElementById("stockPanel").classList.add("hidden");
    document.getElementById("homeBox").classList.remove("hidden");
    document.getElementById("buyerModeBar").classList.remove("hidden");
    renderHome();
    renderCart();
  }

  function checkPin() {
    if (document.getElementById("pinInput").value.trim() === PIN) {
      document.getElementById("pinBox").classList.add("hidden");
      document.getElementById("stockPanel").classList.remove("hidden");
      renderStock();
    } else {
      alert("PIN galat hai. 1234 daalein.");
    }
  }

  function addNewItem() {
    var nEl = document.getElementById("itemNameInput");
    var pEl = document.getElementById("packSizeInput");
    var uEl = document.getElementById("unitSelect");
    var qEl = document.getElementById("itemQtyInput");
    var rEl = document.getElementById("retailPriceInput");
    var wEl = document.getElementById("wholesalePriceInput");

    var nm = nEl.value.trim();
    var pk = Number(pEl.value) || 1;
    var un = uEl.value || "kg";
    var qt = Number(qEl.value);
    var rp = Number(rEl.value) || 50;
    var wp = Number(wEl.value) || rp;

    if (!nm || isNaN(qt) || qt < 0) {
      alert("Item ka naam aur sahi Stock Qty daalein.");
      return;
    }

    items.unshift({ name: nm, packSize: pk, unit: un, qty: qt, retailPrice: rp, wholesalePrice: wp });
    saveI();
    nEl.value = ""; pEl.value = ""; qEl.value = ""; rEl.value = ""; wEl.value = "";
    renderStock();
  }

  var bLogin = document.getElementById("loginToggleBtn");
  var bPinCancel = document.getElementById("pinCancelBtn");
  var bPinSubmit = document.getElementById("pinSubmitBtn");
  var bLock = document.getElementById("lockBtn");
  var bSaveItem = document.getElementById("saveItemBtn");
  var bRetail = document.getElementById("retailModeBtn");
  var bWholesale = document.getElementById("wholesaleModeBtn");
  var sType = document.getElementById("pickupOrDelivery");
  v
