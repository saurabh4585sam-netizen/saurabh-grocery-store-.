(function () {
  var PIN = "1234";
  var LOW_STOCK_THRESHOLD = 3;
  var items = [];
  var orders = [];
  var cart = [];
  var mode = "Retail";
  var ownerWhatsapp = "";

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

  try {
    var savedWa = localStorage.getItem("sgs_owner_whatsapp");
    if (savedWa) ownerWhatsapp = savedWa.replace(/\D/g, "").slice(-10);
  } catch (e) {
    ownerWhatsapp = "";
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

  function saveWhatsappNumber() {
    var inp = document.getElementById("ownerWaInput");
    if (!inp) return;
    var clean = inp.value.replace(/\D/g, "");
    if (clean.length !== 10) {
      alert("Kripya apna 10-digit WhatsApp number daalein.");
      return;
    }
    ownerWhatsapp = clean;
    try {
      localStorage.setItem("sgs_owner_whatsapp", ownerWhatsapp);
    } catch (e) {}
    alert("WhatsApp alert number save ho gaya: +91 " + ownerWhatsapp);
  }

  function buildWhatsappUrl(orderObj) {
    var lines = [
      "*SAURABH GROCERY STORE — NEW ORDER*",
      "Mode: " + orderObj.mode + " (" + orderObj.type + ")",
      "Customer: " + orderObj.name + " (" + orderObj.phone + ")",
      "Items: " + orderObj.itemsSummary,
      "Total Amount: Rs." + orderObj.total,
      "Time: " + orderObj.time
    ];
    var text = encodeURIComponent(lines.join("\n"));
    if (ownerWhatsapp && ownerWhatsapp.length === 10) {
      return "https://wa.me/91" + ownerWhatsapp + "?text=" + text;
    }
    return "https://wa.me/?text=" + text;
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

    if (mode === "Retail") {
      rBtn.className = "py-2 px-3 rounded-xl text-xs font-bold bg-gray-900 text-white";
      wBtn.className = "py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 text-gray-800";
      if (note) note.textContent = "Retail Mode: Ghar baithe order karein ya store pickup chunein.";
    } else {
      wBtn.className = "py-2 px-3 rounded-xl text-xs font-bold bg-amber-400 text-gray-950";
      rBtn.className = "py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 text-gray-800";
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
      box.innerHTML = '<p class="text-xs text-gray-500">Abhi koi stock item nahi hai. Store Stock Login (1234) se item add karein.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var qtyNum = Number(it.qty || 0);
      var rate = getRate(it);
      var measureText = formatMeasurement(it);

      html +=
        '<div class="border rounded-xl p-3 flex items-center justify-between gap-2">' +
          "<div>" +
            '<p class="font-bold text-xs">' + it.name + ' <span class="text-amber-700">(' + measureText + ")</span></p>" +
            '<p class="text-[11px] text-gray-600">Stock: <b>' + qtyNum + "</b> • " + mode + " Rate: <b>₹" + rate + "</b></p>" +
          "</div>" +
          '<button type="button" data-shop-idx="' + i + '"' +
            (qtyNum <= 0 ? " disabled " : " ") +
            'class="add-shop-btn px-3 py-1.5 rounded-xl text-xs font-bold ' +
            (qtyNum <= 0 ? "bg-red-100 text-red-500" : "bg-gray-900 text-white") + '">' +
            (qtyNum <= 0 ? "Out" : "Add ₹" + rate) +
          "</button>" +
        "</div>";
    }
    box.innerHTML = html;

    var addBtns = document.querySelectorAll(".add-shop-btn");
    for (var j = 0; j < addBtns.length; j++) {
      addBtns[j].addEventListener("click", function () {
        var idx = Number(this.getAttribute("data-shop-idx"));
        addToCart(idx);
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
      box.innerHTML = '<p class="text-gray-500">Cart khaali hai. Upar se item add karein.</p>';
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
        '<div class="border rounded-xl p-2.5 flex items-center justify-between gap-2 bg-slate-50">' +
          '<span class="font-semibold">' + it.name + " (" + formatMeasurement(it) + ") × " + c.qty + "</span>" +
          '<b>₹' + line + "</b>" +
        "</div>";
    }
    box.innerHTML = html;
    if (totalEl) totalEl.textContent = "₹" + total;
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

    var createdOrder = {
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

    orders.unshift(createdOrder);
    saveItems();
    saveOrders();
    cart = [];
    document.getElementById("custName").value = "";
    document.getElementById("custPhone").value = "";

    var waUrl = buildWhatsappUrl(createdOrder);

    if (msgBox) {
      msgBox.classList.remove("hidden");
      msgBox.innerHTML =
        "<p><b>Order Confirm!</b> (" + mode + " • " + type + ") — Total: <b>₹" + total + "</b> for " + name + " (" + phone + ").</p>" +
        '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="inline-block bg-emerald-600 text-white font-semibold px-3 py-2 rounded-xl text-xs">Send Order Update on WhatsApp</a>';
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
      box.innerHTML = '<p class="text-emerald-800 font-medium">Sabhi items ka stock safe hai (3 se zyada).</p>';
      return;
    }

    var html = "";
    for (var j = 0; j < lowList.length; j++) {
      var entry = lowList[j];
      var tag = entry.qty === 0 ? "OUT OF STOCK" : "LOW STOCK";
      html +=
        '<p class="text-red-800">• <b>' + entry.item.name + " (" + formatMeasurement(entry.item) + ")</b> — <b>" + entry.qty + "</b> left [" + tag + "]</p>";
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
      box.innerHTML = '<p class="text-xs text-gray-500">Abhi koi order save nahi hai.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var currentStatus = o.status || "Pending";
      var badgeClass =
        currentStatus === "Completed"
          ? "bg-emerald-100 text-emerald-800"
          : currentStatus === "Cancelled"
          ? "bg-red-100 text-red-700"
          : currentStatus === "Packed"
          ? "bg-amber-100 text-amber-900"
          : "bg-slate-200 text-gray-800";
      var waLink = buildWhatsappUrl(o);

      html +=
        '<div class="border rounded-xl p-2.5 text-xs space-y-2 bg-slate-50">' +
          '<div class="flex justify-between items-start gap-2">' +
            "<div>" +
              '<b>' + o.name + " (" + o.phone + ")</b> • <span class='font-bold text-emerald-700'>₹" + o.total + "</span>" +
              '<p class="text-[11px] text-gray-700">' + o.mode + " • " + o.type + "</p>" +
              '<p class="text-[11px] text-gray-600">' + o.itemsSummary + "</p>" +
              '<p class="text-[10px] text-gray-400">' + o.time + "</p>" +
            "</div>" +
            '<span class="text-[10px] px-2 py-1 rounded-lg font-bold shrink-0 ' + badgeClass + '">' + currentStatus + "</span>" +
          "</div>" +
          '<div class="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200">' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Packed" class="ord-st-btn px-2 py-1 rounded-lg bg-amber-100 text-amber-950 text-[11px] font-semibold">Packed</button>' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Completed" class="ord-st-btn px-2 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-[11px] font-semibold">Completed</button>' +
            '<button type="button" data-ord-idx="' + i + '" data-st="Cancelled" class="ord-st-btn px-2 py-1 rounded-lg bg-red-100 text-red-800 text-[11px] font-semibold">Cancel</button>' +
            '<a href="' + waLink + '" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold ml-auto">WhatsApp</a>' +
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
    var waInp = document.getElementById("ownerWaInput");
    if (waInp && ownerWhatsapp) {
      waInp.value = ownerWhatsapp;
    }

    var listEl = document.getElementById("stockList");
    if (!listEl) return;

    if (!items.length) {
      listEl.innerHTML = '<p class="text-xs text-gray-500">Abhi koi item add nahi hai. Upar se add karein.</p>';
    } else {
      var html = "";
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var measureText = formatMeasurement(it);
        var qtyNum = Number(it.qty || 0);
        var rPrice = Number(it.retailPrice || 50);
        var wPrice = Number(it.wholesalePrice || rPrice);
        var lowTag = qtyNum <= LOW_STOCK_THRESHOLD ? ' <span class="text-red-600 font-bold">(Low)</span>' : "";

        html +=
          '<div class="border rounded-xl p-3 space-y-2">' +
            '<div class="flex items-center justify-between gap-2">' +
              "<div>" +
                '<p class="font-bold text-xs">' + it.name + ' <span class="text-amber-700">(' + measureText + ")</span>" + lowTag + "</p>" +
                '<p class="text-[11px] text-gray-600">Stock: <b>' + qtyNum + "</b> • Retail: ₹" + rPrice + " • Wholesale: ₹" + wPrice + "</p>" +
              "</div>" +
              '<div class="flex items-center gap-1.5">' +
                '<button type="button" data-idx="' + i + '" data-d="-1" class="step-btn w-7 h-7 border rounded-lg font-bold">-</button>' +
                '<button type="button" data-idx="' + i + '" data-d="1" class="step-btn w-7 h-7 border rounded-lg font-bold">+</button>' +
              "</div>" +
            "</div>" +
            '<div class="flex items-center gap-2 pt-1 border-t border-slate-100">' +
              '<button type="button" data-edit-idx="' + i + '" class="edit-item-btn px-2.5 py-1 rounded-lg bg-slate-100 text-gray-900 text-xs font-semibold">Edit</button>' +
              '<button type="button" data-del-idx="' + i + '" class="del-item-btn px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-semibold ml-auto">Delete</button>' +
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
      ownerWhatsapp: ownerWhatsapp,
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
        if (parsed && parsed.ownerWhatsapp) {
          ownerWhatsapp = String(parsed.ownerWhatsapp).replace(/\D/g, "").slice(-10);
          localStorage.setItem("sgs_owner_whatsapp", ownerWhatsapp);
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
      retailPrice: retailPr
