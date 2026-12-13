(function () {
  var PIN = "1234";
  var LOW_STOCK_THRESHOLD = 3;
  var STORE_WHATSAPP_NUMBER = "916307610678";

  var items = [];
  var orders = [];
  var cart = [];
  var mode = "Retail";
  var lastWhatsAppText = "";

  try {
    var sItems = localStorage.getItem("sgs_step1_items");
    if (sItems) items = JSON.parse(sItems) || [];
  } catch (e) {
    items = [];
  }

  try {
    var sOrders = localStorage.getItem("sgs_step3_orders");
    if (sOrders) orders = JSON.parse(sOrders) || [];
  } catch (e) {
    orders = [];
  }

  function saveItems() {
    try {
      localStorage.setItem("sgs_step1_items", JSON.stringify(items));
    } catch (e) {}
  }

  function saveOrders() {
    try {
      localStorage.setItem("sgs_step3_orders", JSON.stringify(orders));
    } catch (e) {}
  }

  function formatMeasurement(item) {
    var packVal = item.packSize ? item.packSize : 1;
    var unitVal = item.unit ? item.unit : "pcs";
    return packVal + " " + unitVal;
  }

  function getRate(item) {
    var r = Number(item.retailPrice || 50);
    var w = Number(item.wholesalePrice || r);
    return mode === "Wholesale" ? w : r;
  }

  function updateCounter() {
    var el = document.getElementById("itemCounter");
    if (el) {
      el.textContent = "Saved Stock Items: " + items.length + " • Total Orders: " + orders.length;
    }
  }

  function setMode(newMode) {
    mode = newMode;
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

    renderShopItems();
    renderCart();
  }

  function renderShopItems() {
    updateCounter();
    var box = document.getElementById("shopItemsList");
    if (!box) return;

    if (!items.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi stock item nahi hai. Store Stock Login (1234) se item add karein.</p>';
      return;
    }

    var rateLabel = mode === "Wholesale" ? "Wholesale Rate" : "Retail Rate";
    var html = "";
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var qtyNum = Number(it.qty || 0);
      var rate = getRate(it);
      var measureText = formatMeasurement(it);

      html +=
        '<div class="item-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
          "<div>" +
            '<div style="font-weight:700;font-size:14px;">' + it.name + ' <span style="color:#d97706;">(' + measureText + ")</span></div>" +
            '<div style="font-size:12px;color:#4b5563;margin-top:3px;">Stock: <b>' + qtyNum + "</b> • " + rateLabel + ": <b>₹" + rate + "</b></div>" +
          "</div>" +
          '<button type="button" data-shop-idx="' + i + '"' +
            (qtyNum <= 0 ? " disabled " : " ") +
            'class="add-shop-btn" style="border:0;border-radius:10px;padding:9px 14px;font-size:12px;font-weight:700;cursor:pointer;' +
            (qtyNum <= 0 ? "background:#fee2e2;color:#dc2626;" : "background:#111827;color:#ffffff;") + '">' +
            (qtyNum <= 0 ? "Out" : "Add ₹" + rate) +
          "</button>" +
        "</div>";
    }
    box.innerHTML = html;

    var addBtns = document.querySelectorAll(".add-shop-btn");
    for (var j = 0; j < addBtns.length; j++) {
      addBtns[j].addEventListener("click", function () {
        addToCart(Number(this.getAttribute("data-shop-idx")));
      });
    }
  }

  function addToCart(idx) {
    var it = items[idx];
    if (!it || Number(it.qty || 0) <= 0) return;

    var found = -1;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].itemIndex === idx) {
        found = i;
        break;
      }
    }

    var nextQty = (found !== -1 ? cart[found].qty : 0) + 1;
    if (nextQty > Number(it.qty || 0)) {
      alert("Available stock se zyada quantity nahi le sakte.");
      return;
    }

    if (found !== -1) {
      cart[found].qty = nextQty;
    } else {
      cart.push({ itemIndex: idx, qty: 1 });
    }
    renderCart();
  }

  function renderCart() {
    var box = document.getElementById("cartBox");
    var totalEl = document.getElementById("totalAmountText");
    if (!box) return;

    if (!cart.length) {
      box.innerHTML = '<p style="margin:0;color:#6b7280;">Cart khaali hai. Upar se item add karein.</p>';
      if (totalEl) totalEl.textContent = "₹0";
      return;
    }

    var total = 0;
    var html = "";
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var it = items[c.itemIndex];
      if (!it) continue;
      var rate = getRate(it);
      var line = rate * c.qty;
      total += line;

      html +=
        '<div style="border:1px solid #e5e7eb;border-radius:10px;padding:9px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;background:#f9fafb;">' +
          '<span style="font-weight:600;">' + it.name + " (" + formatMeasurement(it) + ") × " + c.qty + "</span>" +
          "<b>₹" + line + "</b>" +
        "</div>";
    }
    box.innerHTML = html;
    if (totalEl) totalEl.textContent = "₹" + total;
  }

  function buildWhatsAppMessage(orderObj) {
    return (
      "*SAURABH GROCERY STORE — NEW ORDER*\n" +
      "Mode: " + orderObj.mode + " (" + orderObj.type + ")\n" +
      "Customer / Shop: " + orderObj.name + "\n" +
      "Phone: " + orderObj.phone + "\n" +
      "Items: " + orderObj.itemsSummary + "\n" +
      "Total Amount: ₹" + orderObj.total + "\n" +
      "Time: " + orderObj.time
    );
  }

  function shareOrderOnWhatsApp() {
    if (!lastWhatsAppText) {
      alert("Pehle order place karein, uske baad WhatsApp par share karein.");
      return;
    }
    var cleanNum = String(STORE_WHATSAPP_NUMBER || "").replace(/\D/g, "");
    var encoded = encodeURIComponent(lastWhatsAppText);
    var url = cleanNum
      ? "https://wa.me/" + cleanNum + "?text=" + encoded
      : "https://wa.me/?text=" + encoded;
    window.open(url, "_blank");
  }

  function placeOrder() {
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
    var summaryParts = [];
    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var it = items[c.itemIndex];
      if (!it) continue;
      var rate = getRate(it);
      var line = rate * c.qty;
      total += line;
      it.qty = Math.max(0, Number(it.qty || 0) - c.qty);
      summaryParts.push(it.name + " (" + formatMeasurement(it) + ") ×" + c.qty);
    }

    var newOrder = {
      id: Date.now(),
      mode: mode,
      type: type,
      name: name,
      phone: phone,
      itemsSummary: summaryParts.join(", "),
      total: total,
      status: "Pending",
      time: new Date().toLocaleString()
    };

    orders.unshift(newOrder);
    lastWhatsAppText = buildWhatsAppMessage(newOrder);

    saveItems();
    saveOrders();
    cart = [];
    document.getElementById("custName").value = "";
    document.getElementById("custPhone").value = "";

    if (msgBox) {
      msgBox.classList.remove("hidden");
      msgBox.innerHTML =
        "<div><b>Order Confirm!</b> (" + mode + " • " + type + ") — Total: <b>₹" + total + "</b> for " + name + " (" + phone + "). Stock update ho gaya hai.</div>" +
        '<button type="button" id="waShareBtn" style="margin-top:10px;width:100%;background:#16a34a;color:#ffffff;border:0;border-radius:10px;padding:10px;font-size:12px;font-weight:700;cursor:pointer;">Share Order on WhatsApp (6307610678)</button>';

      var waBtn = document.getElementById("waShareBtn");
      if (waBtn) {
        waBtn.addEventListener("click", shareOrderOnWhatsApp);
      }
    }

    renderShopItems();
    renderCart();
  }

  function renderLowStockAlert() {
    var box = document.getElementById("lowStockBox");
    if (!box) return;

    var lowList = [];
    for (var i = 0; i < items.length; i++) {
      var q = Number(items[i].qty || 0);
      if (q <= LOW_STOCK_THRESHOLD) {
        lowList.push({ item: items[i], qty: q });
      }
    }

    if (!lowList.length) {
      box.innerHTML = '<div style="color:#065f46;font-weight:600;">Sabhi items ka stock safe hai (3 se zyada).</div>';
      return;
    }

    var html = "";
    for (var j = 0; j < lowList.length; j++) {
      var entry = lowList[j];
      var tag = entry.qty === 0 ? "OUT OF STOCK" : "LOW STOCK";
      html +=
        '<div style="color:#991b1b;margin-top:3px;">• <b>' + entry.item.name + " (" + formatMeasurement(entry.item) + ")</b> — <b>" + entry.qty + "</b> left [" + tag + "]</div>";
    }
    box.innerHTML = html;
  }

  function updateOrderStatus(orderIdx, nextStatus) {
    if (!orders[orderIdx]) return;
    orders[orderIdx].status = nextStatus;
    saveOrders();
    renderOrdersList();
  }

  function renderOrdersList() {
    var box = document.getElementById("ordersListBox");
    if (!box) return;

    if (!orders.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi order save nahi hai.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var currentStatus = o.status || "Pending";
      var badgeStyle =
        currentStatus === "Completed"
          ? "background:#dcfce7;color:#166534;"
          : currentStatus === "Cancelled"
          ? "background:#fee2e2;color:#991b1b;"
          : currentStatus === "Packed"
          ? "background:#fef3c7;color:#92400e;"
          : "background:#e5e7eb;color:#1f2937;";

      html +=
        '<div class="item-card" style="background:#f9fafb;font-size:12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
            "<div>" +
              '<div style="font-weight:700;font-size:13px;">' + o.name + " (" + o.phone + ")</div>" +
              '<div style="color:#4b5563;margin-top:2px;">' + o.mode + " • " + o.type + "</div>" +
              '<div style="color:#374151;margin-top:3px;">' + o.itemsSummary + "</div>" +
              '<div style="font-size:11px;color:#9ca3af;margin-top:3px;">' + o.time + "</div>" +
            "</div>" +
            '<div style="text-align:right;">' +
              '<div style="font-weight:800;color:#059669;font-size:13px;">₹' + o.total + "</div>" +
              '<span style="display:inline-block;margin-top:4px;font-size:10px;padding:3px 8px;border-radius:8px;font-weight:700;' + badgeStyle + '">' + currentStatus + "</span>" +
            "</div>" +
          "</div>" +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid #e5e7eb;">' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Packed" class="ord-st-btn btn-edit">Packed</button>' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Completed" class="ord-st-btn btn-edit">Completed</button>' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Cancelled" class="ord-st-btn btn-delete">Cancel</button>' +
          "</div>" +
        "</div>";
    }
    box.innerHTML = html;

    var stBtns = document.querySelectorAll(".ord-st-btn");
    for (var k = 0; k < stBtns.length; k++) {
      stBtns[k].addEventListener("click", function () {
        updateOrderStatus(Number(this.getAttribute("data-ord-idx")), this.getAttribute("data-st"));
      });
    }
  }

  function renderStock() {
    updateCounter();
    renderLowStockAlert();
    var listEl = document.getElementById("stockList");
    if (!listEl) return;

    if (!items.length) {
      listEl.innerHTML = '<p style="margin:0;font-size:12px;color:#6b7280;">Abhi koi item add nahi hai. Upar se add karein.</p>';
    } else {
      var html = "";
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var measureText = formatMeasurement(it);
        var qtyNum = Number(it.qty || 0);
        var rPrice = Number(it.retailPrice || 50);
        var wPrice = Number(it.wholesalePrice || rPrice);
        var lowTag = qtyNum <= LOW_STOCK_THRESHOLD ? ' <span style="color:#dc2626;font-weight:700;">(Low)</span>' : "";

        html +=
          '<div class="item-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
              "<div>" +
                '<div style="font-weight:700;font-size:14px;">' + it.name + ' <span style="color:#d97706;">(' + measureText + ")</span>" + lowTag + "</div>" +
                '<div style="font-size:12px;color:#4b5563;margin-top:3px;">Stock: <b>' + qtyNum + "</b> • Retail: ₹" + rPrice + " • Wholesale: ₹" + wPrice + "</div>" +
              "</div>" +
              '<div style="display:flex;gap:8px;">' +
                '<button type="button" data-idx="' + i + '" data-d="-1" class="step-btn">-</button>' +
                '<button type="button" data-idx="' + i + '" data-d="1" class="step-btn">+</button>' +
              "</div>" +
            "</div>" +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid #f3f4f6;">' +
              '<button type="button" data-edit-idx="' + i + '" class="edit-item-btn btn-edit">Edit</button>' +
              '<button type="button" data-del-idx="' + i + '" class="del-item-btn btn-delete">Delete</button>' +
            "</div>" +
          "</div>";
      }
      listEl.innerHTML = html;

      var btns = document.querySelectorAll(".step-btn");
      for (var j = 0; j < btns.length; j++) {
        btns[j].addEventListener("click", function () {
          var idx = Number(this.getAttribute("data-idx"));
          var d = Number(this.getAttribute("data-d"));
          if (items[idx]) {
            items[idx].qty = Math.max(0, Number(items[idx].qty || 0) + d);
            saveItems();
            renderStock();
          }
        });
      }

      var editBtns = document.querySelectorAll(".edit-item-btn");
      for (var k = 0; k < editBtns.length; k++) {
        editBtns[k].addEventListener("click", function () {
          editItem(Number(this.getAttribute("data-edit-idx")));
        });
      }

      var delBtns = document.querySelectorAll(".del-item-btn");
      for (var m = 0; m < delBtns.length; m++) {
        delBtns[m].addEventListener("click", function () {
          deleteItem(Number(this.getAttribute("data-del-idx")));
        });
      }
    }

    renderOrdersList();
  }

  function editItem(idx) {
    var current = items[idx];
    if (!current) return;

    var newName = prompt("Item ka naam:", current.name);
    if (newName === null || !newName.trim()) return;

    var newPack = Number(prompt("Pack size:", current.packSize || 1));
    if (isNaN(newPack) || newPack <= 0) return;

    var newUnit = prompt("Unit (kg, g, L, mL, pcs, pack, crate, dozen):", current.unit || "pcs");
    if (newUnit === null) return;

    var newQty = Number(prompt("Stock quantity:", Number(current.qty || 0)));
    if (isNaN(newQty) || newQty < 0) return;

    var newRetail = Number(prompt("Retail price ₹:", Number(current.retailPrice || 50)));
    var newWholesale = Number(prompt("Wholesale price ₹:", Number(current.wholesalePrice || newRetail)));

    items[idx] = {
      name: newName.trim(),
      packSize: newPack,
      unit: newUnit.trim() || "pcs",
      qty: newQty,
      retailPrice: isNaN(newRetail) ? 50 : newRetail,
      wholesalePrice: isNaN(newWholesale) ? 50 : newWholesale
    };
    saveItems();
    renderStock();
  }

  function deleteItem(idx) {
    var target = items[idx];
    if (!target) return;
    if (!confirm('Kya aap "' + target.name + '" ko delete karna chahte hain?')) return;
    items.splice(idx, 1);
    saveItems();
    renderStock();
  }

  function exportBackup() {
    var payload = {
      items: items,
      orders: orders,
      exportedAt: new Date().toISOString()
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "saurabh-grocery-store-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importBackup(event) {
    var file = event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        if (parsed && parsed.items) {
          items = parsed.items;
          saveItems();
        }
        if (parsed && parsed.orders) {
          orders = parsed.orders;
          saveOrders();
        }
        renderStock();
        renderShopItems();
        renderCart();
        alert("Backup restore ho gaya!");
      } catch (e) {
        alert("Invalid JSON backup file.");
      }
    };
    reader.readAsText(file);
  }

  function showPinBox() {
    document.getElementById("homeBox").classList.add("hidden");
    document.getElementById("buyerModeBar").classList.add("hidden");
    document.getElementById("stockPanel").classList.add("hidden");
    document.getElementById("pinBox").classList.remove("hidden");
    var inp = document.getElementById("pinInput");
    inp.value = "";
    inp.focus();
  }

  function showHomeBox() {
    document.getElementById("pinBox").classList.add("hidden");
    document.getElementById("stockPanel").classList.add("hidden");
    document.getElementById("homeBox").classList.remove("hidden");
    document.getElementById("buyerModeBar").classList.remove("hidden");
    renderShopItems();
    renderCart();
  }

  function checkPin() {
    var val = document.getElementById("pinInput").value.trim();
    if (val === PIN) {
      document.getElementById("pinBox").classList.add("hidden");
      document.getElementById("stockPanel").classList.remove("hidden");
      renderStock();
    } else {
      alert("PIN galat hai. 1234 daalein.");
    }
  }

  function addItem() {
    var nameEl = document.getElementById("itemNameInput");
    var packEl = document.getElementById("packSizeInput");
    var unitEl = document.getElementById("unitSelect");
    var qtyEl = document.getElementById("itemQtyInput");
    var rEl = document.getElementById("retailPriceInput");
    var wEl = document.getElementById("wholesalePriceInput");

    var name = nameEl.value.trim();
    var packSize = Number(packEl.value) || 1;
    var unit = unitEl.value || "kg";
    var qty = Number(qtyEl.value);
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
    saveItems();

    nameEl.value = "";
    packEl.value = "";
    qtyEl.value = "";
    rEl.value = "";
    wEl.value = "";
    renderStock();
  }

  document.getElementById("loginToggleBtn").addEventListener("click", showPinBox);
  document.getElementById("pinCancelBtn").addEventListener("click", showHomeBox);
  document.getElementById("pinSubmitBtn").addEventListener("click", checkPin);
  document.getElementById(
