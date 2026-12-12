(function () {
  var PIN = "1234";
  var LOW_STOCK_THRESHOLD = 3;
  var items = [];
  var orders = [];
  var cart = [];
  var mode = "Retail";

  try {
    var savedItems = localStorage.getItem("sgs_step1_items");
    if (savedItems) items = JSON.parse(savedItems) || [];
  } catch (e) {
    items = [];
  }

  try {
    var savedOrders = localStorage.getItem("sgs_step3_orders");
    if (savedOrders) orders = JSON.parse(savedOrders) || [];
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
    var counter = document.getElementById("itemCounter");
    if (counter) {
      counter.textContent = "Saved Stock Items: " + items.length + " • Total Orders: " + orders.length;
    }
  }

  function setMode(newMode) {
    mode = newMode;
    cart = [];
    var rBtn = document.getElementById("retailModeBtn");
    var wBtn = document.getElementById("wholesaleModeBtn");
    var note = document.getElementById("modeNote");

    if (rBtn && wBtn) {
      if (mode === "Retail") {
        rBtn.style.background = "#111827";
        rBtn.style.color = "#ffffff";
        wBtn.style.background = "#f1f5f9";
        wBtn.style.color = "#0f172a";
        if (note) note.textContent = "Retail Mode: Ghar baithe order karein ya store pickup chunein.";
      } else {
        wBtn.style.background = "#fbbf24";
        wBtn.style.color = "#111827";
        rBtn.style.background = "#f1f5f9";
        rBtn.style.color = "#0f172a";
        if (note) note.textContent = "Wholesale Mode: Bulk/retailer rate ke saath order karein.";
      }
    }

    renderShopItems();
    renderCart();
  }

  function renderShopItems() {
    updateCounter();
    var box = document.getElementById("shopItemsList");
    if (!box) return;

    if (!items.length) {
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#64748b;">Abhi koi stock item nahi hai. Upar Store Stock Login (1234) se item add karein.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var qtyNum = Number(it.qty || 0);
      var rate = getRate(it);
      var measureText = formatMeasurement(it);

      html +=
        '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          "<div>" +
            '<div style="font-weight:700;font-size:13px;">' + it.name + ' <span style="color:#b45309;">(' + measureText + ")</span></div>" +
            '<div style="font-size:11px;color:#475569;margin-top:2px;">Stock: <b>' + qtyNum + "</b> • " + mode + " Rate: <b>₹" + rate + "</b></div>" +
          "</div>" +
          '<button type="button" data-shop-idx="' + i + '"' +
            (qtyNum <= 0 ? " disabled " : " ") +
            'class="add-shop-btn" style="border:0;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:700;cursor:pointer;' +
            (qtyNum <= 0 ? "background:#fee2e2;color:#b91c1c;" : "background:#111827;color:#ffffff;") + '">' +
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
      box.innerHTML = '<p style="margin:0;color:#64748b;">Cart khaali hai. Upar se item add karein.</p>';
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
        '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;background:#f8fafc;">' +
          '<span style="font-weight:600;">' + it.name + " (" + formatMeasurement(it) + ") × " + c.qty + "</span>" +
          "<b>₹" + line + "</b>" +
        "</div>";
    }
    box.innerHTML = html;
    if (totalEl) totalEl.textContent = "₹" + total;
  }

  function placeOrder() {
    var nameEl = document.getElementById("custName");
    var phoneEl = document.getElementById("custPhone");
    var typeEl = document.getElementById("pickupOrDelivery");
    var msgBox = document.getElementById("orderMsg");

    var name = nameEl ? nameEl.value.trim() : "";
    var phone = phoneEl ? phoneEl.value.trim() : "";
    var type = typeEl ? typeEl.value : "Store Pickup";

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

    orders.unshift({
      id: Date.now(),
      mode: mode,
      type: type,
      name: name,
      phone: phone,
      itemsSummary: summaryParts.join(", "),
      total: total,
      status: "Pending",
      time: new Date().toLocaleString()
    });

    saveItems();
    saveOrders();
    cart = [];
    if (nameEl) nameEl.value = "";
    if (phoneEl) phoneEl.value = "";

    if (msgBox) {
      msgBox.classList.remove("hidden");
      msgBox.innerHTML = "<b>Order Confirm!</b> (" + mode + " • " + type + ") — Total: <b>₹" + total + "</b> for " + name + " (" + phone + ").";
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
        '<div style="color:#991b1b;margin-bottom:2px;">• <b>' + entry.item.name + " (" + formatMeasurement(entry.item) + ")</b> — <b>" + entry.qty + "</b> left [" + tag + "]</div>";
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
      box.innerHTML = '<p style="margin:0;font-size:12px;color:#64748b;">Abhi koi order save nahi hai.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var currentStatus = o.status || "Pending";
      var badgeBg =
        currentStatus === "Completed"
          ? "#dcfce7;color:#166534;"
          : currentStatus === "Cancelled"
          ? "#fee2e2;color:#991b1b;"
          : currentStatus === "Packed"
          ? "#fef3c7;color:#92400e;"
          : "#e2e8f0;color:#1e293b;";

      html +=
        '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px;font-size:12px;background:#f8fafc;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
            "<div>" +
              "<b>" + o.name + " (" + o.phone + ")</b> • <span style='font-weight:700;color:#047857;'>₹" + o.total + "</span>" +
              '<div style="font-size:11px;color:#334155;margin-top:2px;">' + o.mode + " • " + o.type + "</div>" +
              '<div style="font-size:11px;color:#475569;margin-top:2px;">' + o.itemsSummary + "</div>" +
              '<div style="font-size:10px;color:#94a3b8;margin-top:2px;">' + o.time + "</div>" +
            "</div>" +
            '<span style="font-size:10px;padding:4px 8px;border-radius:8px;font-weight:700;background:' + badgeBg + '">' + currentStatus + "</span>" +
          "</div>" +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:6px;border-top:1px solid #e2e8f0;">' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Packed" class="ord-st-btn btn-light">Packed</button>' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Completed" class="ord-st-btn btn-light">Completed</button>' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Cancelled" class="ord-st-btn btn-danger">Cancel</button>' +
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
      listEl.innerHTML = '<p style="margin:0;font-size:12px;color:#64748b;">Abhi koi item add nahi hai. Upar se add karein.</p>';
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
          '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
              "<div>" +
                '<div style="font-weight:700;font-size:13px;">' + it.name + ' <span style="color:#b45309;">(' + measureText + ")</span>" + lowTag + "</div>" +
                '<div style="font-size:11px;color:#475569;margin-top:2px;">Stock: <b>' + qtyNum + "</b> • Retail: ₹" + rPrice + " • Wholesale: ₹" + wPrice + "</div>" +
              "</div>" +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" data-idx="' + i + '" data-d="-1" class="step-btn btn-light" style="width:30px;height:30px;padding:0;font-weight:700;">-</button>' +
                '<button type="button" data-idx="' + i + '" data-d="1" class="step-btn btn-light" style="width:30px;height:30px;padding:0;font-weight:700;">+</button>' +
              "</div>" +
            "</div>" +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:6px;border-top:1px solid #f1f5f9;">' +
              '<button type="button" data-edit-idx="' + i + '" class="edit-item-btn btn-light">Edit</button>' +
              '<button type="button" data-del-idx="' + i + '" class="del-item-btn btn-danger">Delete</button>' +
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
    var homeBox = document.getElementById("homeBox");
    var modeBar = document.getElementById("buyerModeBar");
    var stockPanel = document.getElementById("stockPanel");
    var pinBox = document.getElementById("pinBox");
    if (homeBox) homeBox.classList.add("hidden");
    if (modeBar) modeBar.classList.add("hidden");
    if (stockPanel) stockPanel.classList.add("hidden");
    if (pinBox) pinBox.classList.remove("hidden");
    var inp = document.getElementById("pinInput");
    if (inp) {
      inp.value = "";
      inp.focus();
    }
  }

  function showHomeBox() {
    var pinBox = document.getElementById("pinBox");
    var stockPanel = document.getElementById("stockPanel");
    var homeBox = document.getElementById("homeBox");
    var modeBar = document.getElementById("buyerModeBar");
    if (pinBox) pinBox.classList.add("hidden");
    if (stockPanel) stockPanel.classList.add("hidden");
    if (homeBox) homeBox.classList.remove("hidden");
    if (modeBar) modeBar.classList.remove("hidden");
    renderShopItems();
    renderCart();
  }

  function checkPin() {
    var inp = document.getElementById("pinInput");
    var val = inp ? inp.value.trim() : "";
    if (val === PIN) {
      var pinBox = document.getElementById("pinBox");
      var stockPanel = document.getElementById("stockPanel");
      if (pinBox) pinBox.classList.add("hidden");
      if (stockPanel) stockPanel.classList.remove("hidden");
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

    var name = nameEl ? nameEl.value.trim() : "";
    var packSize = packEl ? Number(packEl.value) || 1 : 1;
    var unit = unitEl ? unitEl.value || "kg" : "kg";
    var qty = qtyEl ? Number(qtyEl.value) : NaN;
    var retailPrice = rEl ? Number(rEl.value) || 50 : 50;
    var wholesalePrice = wEl ? Number(wEl.value) || retailPrice : retailPrice;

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

    if (nameEl) nameEl.value = "";
    if (packEl) packEl.value = "";
    if (qtyEl) qtyEl.value = "";
    if (rEl) rEl.value = "";
    if (wEl) wEl.value = "";
    renderStock();
  }

  function bindEvents() {
    var loginToggleBtn = document.getElementById("loginToggleBtn");
    var pinCancelBtn = document.getElementById("pinCancelBtn");
    var pinSubmitBtn = document.getElementById("pinSubmitBtn");
    var pinInput = document.getElementById("pinInput");
    var lockBtn = document.getElementById("lockBtn");
    var saveItemBtn = document.getElementById("saveItemBtn");
    var retailModeBtn = document.getElementById("retailModeBtn");
    var wholesaleModeBtn = document.getElementById("wholesaleModeBtn");
    var placeOrderBtn = document.getElementById("placeOrderBtn");
    var exportJsonBtn = document.getElementById("exportJsonBtn");
    var importJsonInput = document.getElementById("importJsonInput");

    if (loginToggleBt
