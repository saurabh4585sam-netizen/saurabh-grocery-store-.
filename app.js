(function () {
  var PIN = "1234";
  var LOW = 3;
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

  function cartSum() {
    var s = 0;
    for (var i = 0; i < cart.length; i++) {
      var it = items[cart[i].idx];
      if (it) s += priceOf(it) * cart[i].qty;
    }
    return s;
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
      rb.className = "mode-btn mode-active";
      wb.className = "mode-btn mode-inactive";
      if (nt) nt.textContent = "Retail Mode: Ghar baithe order karein ya store pickup chunein.";
    } else {
      wb.className = "mode-btn mode-active";
      rb.className = "mode-btn mode-inactive";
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
    if (!box) return;

    if (!cart.length) {
      box.innerHTML = '<p style="margin:0;color:#6b7280;">Cart khaali hai. Upar se item add karein.</p>';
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
    if (tot) tot.textContent = "₹" + sum;
    if (ub) ub.textContent = "Pay ₹" + sum + " via UPI App";
  }

  function sendWa() {
    if (!lastWa) return;
    window.open("https://wa.me/" + WA_NUM + "?text=" + encodeURIComponent(lastWa), "_blank");
  }

  function makeOrder() {
    var nm = document.getElementById("custName").value.trim();
    var ph = document.getElementById("custPhone").value.trim();
    var tp = document.getElementById("pickupOrDelivery").value;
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

    lastAmt = sum;
    var tm = new Date().toLocaleString();
    orders.unshift({
      id: Date.now(),
      mode: mode,
      type: tp,
      name: nm,
      phone: ph,
      itemsSummary: parts.join(", "),
      total: sum,
      status: "Pending",
      time: tm
    });

    lastWa = "*SAURABH GROCERY STORE - ORDER*\n" +
      "Mode: " + mode + " (" + tp + ")\n" +
      "Name: " + nm + "\n" +
      "Phone: " + ph + "\n" +
      "Items: " + parts.join(", ") + "\n" +
      "Total: ₹" + sum + "\n" +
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
        "<div><b>Order Confirm!</b> (" + mode + " • " + tp + ") — Total: <b>₹" + sum + "</b> for " + nm + " (" + ph + ").</div>" +
        '<button type="button" id="mUpi" style="margin-top:10px;width:100%;background:#0
        
