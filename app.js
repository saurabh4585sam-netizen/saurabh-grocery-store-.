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
          "<b>₹" + line + "</b>" +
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

    
