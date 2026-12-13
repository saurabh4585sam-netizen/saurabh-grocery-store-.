(function () {
  var PIN = "1234";
  var LOW_STOCK_THRESHOLD = 3;
  var STORE_WA = "916307610678";
  var UPI_ID = "saurabhgrocerystore@upi";
  var PAYEE_NAME = "SAURABH GROCERY STORE";

  var items = [];
  var orders = [];
  var cart = [];
  var mode = "Retail";
  var lastWaMsg = "";
  var lastOrderAmount = 0;

  try {
    var rawItems = localStorage.getItem("sgs_step1_items");
    if (rawItems) items = JSON.parse(rawItems) || [];
  } catch (e) {
    items = [];
  }

  try {
    var rawOrders = localStorage.getItem("sgs_step3_orders");
    if (rawOrders) orders = JSON.parse(rawOrders) || [];
  } catch (e) {
    orders = [];
  }

  function persistItems() {
    try {
      localStorage.setItem("sgs_step1_items", JSON.stringify(items));
    } catch (e) {}
  }

  function persistOrders() {
    try {
      localStorage.setItem("sgs_step3_orders", JSON.stringify(orders));
    } catch (e) {}
  }

  function initUpiLabel() {
    var el = document.getElementById("upiIdDisplay");
    if (el) el.textContent = UPI_ID;
  }

  function getCurrentCartTotal() {
    var sum = 0;
    for (var i = 0; i < cart.length; i++) {
      var it = items[cart[i].idx];
      if (!it) continue;
      sum += itemRate(it) * cart[i].qty;
    }
    return sum;
  }

  function launchUpi(amount) {
    var amt = Number(amount || 0);
    if (!amt || amt <= 0) {
      alert("Pehle cart mein item add karein ya order place karein.");
      return;
    }
    var uri =
      "upi://pay?pa=" + encodeURIComponent(UPI_ID) +
      "&pn=" + encodeURIComponent(PAYEE_NAME) +
      "&am=" + encodeURIComponent(amt.toFixed(2)) +
      "&cu=INR";
    window.location.href = uri;
  }

  function unitLabel(it) {
    var p = it.packSize ? it.packSize : 1;
    var u = it.unit ? it.unit : "pcs";
    return p + " " + u;
  }

  function itemRate(it) {
    var r = Number(it.retailPrice || 50);
    var w = Number(it.wholesalePrice || r);
    return mode === "Wholesale" ? w : r;
  }

  function refreshCounts() {
    var cEl = document.getElementById("itemCounter");
    if (cEl) {
      cEl.textContent = "Saved Stock Items: " + items.length + " • Total Orders: " + orders.length;
    }
  }

  function switchMode(nextMode) {
    mode = nextMode;
    cart = [];
    var rBtn = document.getElementById("retailModeBtn");
    var wBtn = document.getElementById("wholesaleModeBtn");
    var note = document.getElementById("modeNote");

    if (mode === "Retail") {
      rBtn.className = "mode-btn mode-active";
      wBtn.className = "mode-btn mode-inactive";
      if (note) note.textContent = "Retail Mode: Ghar baithe order karein ya store pickup chunein.";
    } else {
      wBtn.className = "mode-btn mode-active";
      rBtn.className = "mode-btn mode-inactive";
      if (note) note.textContent = "Wholesale Mode: Bulk/retailer rate ke saath order karein.";
    }

    drawShop();
    drawCart();
  }

  function drawShop() {
    refreshCounts();
    var box = document.getElementById("shopItemsList");
    if (!box) return;

    if (!items.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi stock item nahi hai. Store Stock Login (1234) se item add karein.</p>';
      return;
    }

    var lbl = mode === "Wholesale" ? "Wholesale Rate" : "Retail Rate";
    var out = "";
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var q = Number(it.qty || 0);
      var rt = itemRate(it);
      var dis = q <= 0 ? " disabled " : " ";
      var bg = q <= 0 ? "background:#fee2e2;color:#dc2626;" : "background:#111827;color:#ffffff;";
      var bText = q <= 0 ? "Out" : "Add ₹" + rt;

      out += '<div class="item-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">';
      out += "<div>";
      out += '<div style="font-weight:700;font-size:14px;">' + it.name + ' <span style="color:#d97706;">(' + unitLabel(it) + ")</span></div>";
      out += '<div style="font-size:12px;color:#4b5563;margin-top:3px;">Stock: <b>' + q + "</b> • " + lbl + ": <b>₹" + rt + "</b></div>";
      out += "</div>";
      out += '<button type="button" data-sidx="' + i + '"' + dis + 'class="add-item-btn" style="border:0;border-radius:10px;padding:9px 14px;font-size:12px;font-weight:700;cursor:pointer;' + bg + '">' + bText + "</button>";
      out += "</div>";
    }
    box.innerHTML = out;

    var btns = document.querySelectorAll(".add-item-btn");
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener("click", function () {
        addCartItem(Number(this.getAttribute("data-sidx")));
      });
    }
  }

  function addCartItem(idx) {
    var it = items[idx];
    if (!it || Number(it.qty || 0) <= 0) return;

    var pos = -1;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].idx === idx) {
        pos = i;
        break;
      }
    }

    var nextQ = (pos !== -1 ? cart[pos].qty : 0) + 1;
    if (nextQ > Number(it.qty || 0)) {
      alert("Available stock se zyada quantity nahi le sakte.");
      return;
    }

    if (pos !== -1) {
      cart[pos].qty = nextQ;
    } else {
      cart.push({ idx: idx, qty: 1 });
    }
    drawCart();
  }

  function drawCart() {
    var box = document.getElementById("cartBox");
    var totEl = document.getElementById("totalAmountText");
    var upiBtn = document.getElementById("upiPayBtn");
    if (!box) return;

    if (!cart.length) {
      box.innerHTML = '<p style="margin:0;color:#6b7280;">Cart khaali hai. Upar se item add karein.</p>';
      if (totEl) totEl.textContent = "₹0";
      if (upiBtn) upiBtn.textContent = "Pay via UPI App";
      return;
    }

    var total = 0;
    var out = "";
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var it = items[c.idx];
      if (!it) continue;
      var line = itemRate(it) * c.qty;
      total += line;
      out += '<div style="border:1px solid #e5e7eb;border-radius:10px;padding:9px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;background:#f9fafb;">';
      out += '<span style="font-weight:600;">' + it.name + " (" + unitLabel(it) + ") × " + c.qty + "</span>";
      out += "<b>₹" + line + "</b></div>";
    }
    box.innerHTML = out;
    if (totEl) totEl.textContent = "₹" + total;
    if (upiBtn) upiBtn.textContent = "Pay ₹" + total + " via UPI App";
  }

  function openWhatsApp() {
    if (!lastWaMsg) return;
    var url = "https://wa.me/" + STORE_WA + "?text=" + encodeURIComponent(lastWaMsg);
    window.open(url, "_blank");
  }

  function submitOrder() {
    var name = document.getElementById("custName").value.trim();
    var phone = document.getElementById("custPhone").value.trim();
    var type = document.getElementById("pickupOrDelivery").value;
    var msgBox = document.getElementById("orderMsg");

    if (!cart.length) {
      alert("Pehle cart mein item add karein.");
      return;
    }
    if (!name || phone.length < 10) {
      alert("Name aur 10-digit phone number daalein.");
      return;
    }

    var total = 0;
    var lines = [];
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var it = items[c.idx];
      if (!it) continue;
      total += itemRate(it) * c.qty;
      it.qty = Math.max(0, Number(it.qty || 0) - c.qty);
      lines.push(it.name + " (" + unitLabel(it) + ") ×" + c.qty);
    }

    lastOrderAmount = total;
    var nowStr = new Date().toLocaleString();
    var ord = {
      id: Date.now(),
      mode: mode,
      type: type,
      name: name,
      phone: phone,
      itemsSummary: lines.join(", "),
      total: total,
      status: "Pending",
      time: nowStr
    };

    orders.unshift(ord);
    lastWaMsg =
      "*SAURABH GROCERY STORE - ORDER*\n" +
      "Mode: " + mode + " (" + type + ")\n" +
      "Name: " + name + "\n" +
      "Phone: " + phone + "\n" +
      "Items: " + lines.join(", ") + "\n" +
      "Total: ₹" + total + "\n" +
      "UPI ID: " + UPI_ID + "\n" +
      "Time: " + nowStr;

    persistItems();
    persistOrders();
    cart = [];
    document.getElementById("custName").value = "";
    document.getElementById("custPhone").value = "";

    if (msgBox) {
      msgBox.classList.remove("hidden");
      msgBox.innerHTML =
        "<div><b>Order Confirm!</b> (" + mode + " • " + type + ") — Total: <b>₹" + total + "</b> for " + name + " (" + phone + ").</div>" +
        '<button type="button" id="confUpiBtn" style="margin-top:10px;width:100%;background:#0284c7;color:#ffffff;border:0;border-radius:10px;padding:10px;font-size:12px;font-weight:700;cursor:pointer;">Pay ₹' + total + " via UPI</button>" +
        '<button type="button" id="waBtn" style="margin-top:8px;width:100%;background:#16a34a;color:#ffffff;border:0;border-radius:10px;padding:10px;font-size:12px;font-weight:700;cursor:pointer;">Share Order on WhatsApp (6307610678)</button>';
      var uBtn = document.getElementById("confUpiBtn");
      if (uBtn) uBtn.addEventListener("click", function () { launchUpi(lastOrderAmount); });
      var b = document.getElementById("waBtn");
      if (b) b.addEventListener("click", openWhatsApp);
    }

    drawShop();
    drawCart();
  }

  function drawLowAlert() {
    var box = document.getElementById("lowStockBox");
    if (!box) return;

    var low = [];
    for (var i = 0; i < items.length; i++) {
      var q = Number(items[i].qty || 0);
      if (q <= LOW_STOCK_THRESHOLD) {
        low.push({ it: items[i], q: q });
      }
    }

    if (!low.length) {
      box.innerHTML = '<div style="color:#065f46;font-weight:600;">Sabhi items ka stock safe hai (3 se zyada).</div>';
      return;
    }

    var out = "";
    for (var j = 0; j < low.length; j++) {
      var tag = low[j].q === 0 ? "OUT OF STOCK" : "LOW STOCK";
      out += '<div style="color:#991b1b;margin-top:3px;">• <b>' + low[j].it.name + " (" + unitLabel(low[j].it) + ")</b> — <b>" + low[j].q + "</b> left [" + tag + "]</div>";
    }
    box.innerHTML = out;
  }

  function setOrdStatus(idx, st) {
    if (!orders[idx]) return;
    orders[idx].status = st;
    persistOrders();
    drawOrders();
  }

  function drawOrders() {
    var box = document.getElementById("ordersListBox");
    if (!box) return;

    if (!orders.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi order save nahi hai.</p>';
      return;
    }

    var out = "";
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var st = o.status || "Pending";
      var bg =
        st === "Completed"
          ? "background:#dcfce7;color:#166534;"
          : st === "Cancelled"
          ? "background:#fee2e2;color:#991b1b;"
          : st === "Packed"
          ? "background:#fef3c7;color:#92400e;"
          : "background:#e5e7eb;color:#1f2937;";

      out += '<div class="item-card" style="background:#f9fafb;font-size:12px;">';
      out += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">';
      out += "<div>";
      out += '<div style="font-weight:700;font-size:13px;">' + o.name + " (" + o.phone + ")</div>";
      out += '<div style="color:#4b5563;margin-top:2px;">' + o.mode + " • " + o.type + "</div>";
      out += '<div style="color:#374151;margin-top:3px;">' + o.itemsSummary + "</div>";
      out += '<div style="font-size:11px;color:#9ca3af;margin-top:3px;">' + o.time + "</div>";
      out += "</div>";
      out += '<div style="text-align:right;">';
      out += '<div style="font-weight:800;color:#059669;font-size:13px;">₹' + o.total + "</div>";
      out += '<span style="display:inline-block;margin-top:4px;font-size:10px;padding:3px 8px;border-radius:8px;font-weight:700;' + bg + '">' + st + "</span>";
      out += "</div></div>";
      out += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid #e5e7eb;">';
      out += '<button type="button" data-oidx="' + i + '" data-st="Packed" class="ost-btn btn-edit">Packed</button>';
      out += '<button type="button" data-oidx="' + i + '" data-st="Completed" class="ost-btn btn-edit">Completed</button>';
      out += '<button type="button" data-oidx="' + i + '" data-st="Cancelled" class="ost-btn btn-delete">Cancel</button>';
      out += "</div></div>";
    }
    box.innerHTML = out;

    var sbtns = document.querySelectorAll(".ost-btn");
    for (var k = 0; k < sbtns.length; k++) {
      sbtns[k].addEventListener("click", function () {
        setOrdStatus(Number(this.getAttribute("data-oidx")), this.getAttribute("data-st"));
      });
    }
  }

  function drawStock() {
    refreshCounts();
    drawLowAlert();
    var listEl = document.getElementById("stockList");
    if (!listEl) return;

    if (!items.length) {
      listEl.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi item add nahi hai. Upar se add karein.</p>';
    } else {
      var out = "";
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var q = Number(it.qty || 0);
        var rp = Number(it.retailPrice || 50);
        var wp = Number(it.wholesalePrice || rp);
        var lowTag = q <= LOW_STOCK_THRESHOLD ? ' <span style="color:#dc2626;font-weight:700;">(Low)</span>' : "";

        out += '<div class="item-card">';
        out += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">';
        out += "<div>";
        out += '<div style="font-weight:700;font-size:14px;">' + it.name + ' <span style="color:#d97706;">(' + unitLabel(it) + ")</span>" + lowTag + "</div>";
        out += '<div style="font-size:12px;color:#4b5563;margin-top:3px;">Stock: <b>' + q + "</b> • Retail: ₹" + rp + " • Wholesale: ₹" + wp + "</div>";
        out += "</div>";
        out += '<div style="display:flex;gap:8px;">';
        out += '<button type="button" data-idx="' + i + '" data-d="-1" class="qstep-btn step-btn">-</button>';
        out += '<button type="button" data-idx="' + i + '" data-d="1" class="qstep-btn step-btn">+</button>';
        out += "</div></div>";
        out += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid #f3f4f6;">';
        out += '<button type="button" data-eidx="' + i + '" class="edit-btn btn-edit">Edit</button>';
        out += '<button type="button" data-didx="' + i + '" class="del-btn btn-delete">Delete</button>';
        out += "</div></div>";
      }
      listEl.innerHTML = out;

      var qbtns = document.querySelectorAll(".qstep-btn");
      for (var j = 0; j < qbtns.length; j++) {
        qbtns[j].addEventListener("click", function () {
          var idx = Number(this.getAttribute("data-idx"));
          var d = Number(this.getAttribute("data-d"));
          if (items[idx]) {
            items[idx].qty = Math.max(0, Number(items[idx].qty || 0) + d);
            persistItems();
            drawStock();
          }
        });
      }

      var ebtns = document.querySelectorAll(".edit-btn");
      for (var k = 0; k < ebtns.length; k++) {
        ebtns[k].addEventListener("click", function () {
          editOne(Number(this.getAttribute("data-eidx")));
        });
      }

      var dbtns = document.querySelectorAll(".del-btn");
      for (var m = 0; m < dbtns.length; m++) {
        dbtns[m].addEventListener("click", function () {
          delOne(Number(this.getAttribute("data-didx")));
        });
      }
    }

    drawOrders();
  }

  function editOne(idx) {
    var cur = items[idx];
    if (!cur) return;
    var n = prompt("Item ka naam:", cur.name);
    if (n === null || !n.trim()) return;
    var p = Number(prompt("Pack size:", cur.packSize || 1));
    if (isNaN(p) || p <= 0) return;
    var u = prompt("Unit (kg, g, L, mL, pcs, pack, crate, dozen):", cur.unit || "pcs");
    if (u === null) return;
    var q = Number(prompt("Stock quantity:", Number(cur.qty || 0)));
    if (isNaN(q) || q < 0) return;
    var r = Number(prompt("Retail price ₹:", Number(cur.retailPrice || 50)));
    var w = Number(prompt("Wholesale price ₹:", Number(cur.wholesalePrice || r)));

    items[idx] = {
      name: n.trim(),
      packSize: p,
      unit: u.trim() || "pcs",
      qty: q,
      retailPrice: isNaN(r) ? 50 : r,
      wholesalePrice: isNaN(w) ? 50 : w
    };
    persistItems();
    drawStock();
  }

  function delOne(idx) {
    var t = items[idx];
    if (!t) return;
    if (!confirm('Kya aap "' + t.name + '" ko delete karna chahte hain?')) return;
    items.splice(idx, 1);
    persistItems();
    drawStock();
  }

  function doExport() {
    var blob = new Blob([JSON.stringify({ items: items, orders: orders, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "saurabh-grocery-store-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function doImport(ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var parsed = JSON.parse(rd.result);
        if (parsed && parsed.items) {
          items = parsed.items;
          persistItems();
        }
        if (parsed && parsed.orders) {
          orders = parsed.orders;
          persistOrders();
        }
        drawStock();
        drawShop();
        drawCart();
        alert("Backup restore ho gaya!");
      } catch (e) {
        alert("Invalid JSON backup file.");
      }
    };
    rd.readAsText(f);
  }

  function openPin() {
    document.getElementById("homeBox").classList.add("hidden");
    document.getElementById("buyerModeBar").classList.add("hidden");
    document.getElementById("stockPanel").classList.add("hidden");
    document.getElementById("pinBox").classList.remove("hidden");
    var inp = document.getElementById("pinInput");
    inp.value = "";
    inp.focus();
  }

  function openHome() {
    document.getElementById("pinBox").classList.add("hidden");
    document.getElementById("stockPanel").classList.add("hidden");
    document.getElementById("homeBox").classList.remove("hidden");
    document.getElementById("buyerModeBar").classList.remove("hidden");
    drawShop();
    drawCart();
  }

  function verifyPin() {
    if (document.getElementById("pinInput").value.trim() === PIN) {
      document.getElementById("pinBox").classList.add("hidden");
      document.getElementById("stockPanel").classList.remove("hidden");
      drawStock();
    } else {
      alert("PIN galat hai. 1234 daalein.");
    }
  }

  function saveNewItem() {
    var nEl = document.getElementById("itemNameInput");
    var pEl = document.getElementById("packSizeInput");
    var uEl = document.getElementById("unitSelect");
    var qEl = document.getElementById("itemQtyInput");
    var rEl = document.getElementById("retailPriceInput");
    var wEl = document.getElementById("wholesalePriceInput");

    var name = nEl.value.trim();
    var packSize = Number(pEl.value) || 1;
    var unit = uEl.value || "kg";
    var qty = Number(qEl.value);
    var retailPrice = Number(rEl.value) || 50;
    var wholesalePrice = Number(wEl.value) || retailPrice;

    if (!name || isNaN(qty) || qty < 0) {
      alert("Item ka naam aur sahi Stock Qty daalein.");
      return;
    }

    items.unshift({
      name: name,
      packSize: packSize,
      unit: unit,
      qty: qty,
      retailPrice: retailPrice,
      wholesalePrice: wholesalePrice
    });
    persistItems();

    nEl.value = "";
    pEl.value = "";
    qEl.value = "";
    rEl.value = "";
    wEl.value = "";
    drawStock();
  }

  document.getElementById("loginToggleBtn").addEventListener("click", openPin);
  document.getElementById("pinCancelBtn").addEventListener("click", openHome);
  document.getElementById("pinSubmitBtn").addEventListener("click", verifyPin);
  document.getElementById("lockBtn").addEventListener("click", openHome);
  document.getElementById("saveItemBtn").addEventListener("click", saveNewItem);
  document.getElementById("retailMode
