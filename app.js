(function () {
  var OWNER_PIN = "1234";
  var LOW_STOCK_LIMIT = 5;

  var DEFAULT_PRODUCTS = [
    { id: 101, name: "Aashirvaad Atta (5 kg)", category: "Staples & Grains", retailPrice: 235, wholesalePrice: 215, minBulkQty: 5, stock: 18 },
    { id: 102, name: "Sona Masoori Rice (10 kg)", category: "Staples & Grains", retailPrice: 540, wholesalePrice: 495, minBulkQty: 3, stock: 12 },
    { id: 103, name: "Mustard Oil / Sarso Tel (1 L)", category: "Staples & Grains", retailPrice: 155, wholesalePrice: 142, minBulkQty: 10, stock: 24 },
    { id: 104, name: "Cold Drink Crate / Pack (6x750ml)", category: "Beverages & Dairy", retailPrice: 240, wholesalePrice: 210, minBulkQty: 4, stock: 8 },
    { id: 105, name: "UHT Toned Milk (1 L)", category: "Beverages & Dairy", retailPrice: 66, wholesalePrice: 60, minBulkQty: 12, stock: 20 },
    { id: 106, name: "Biscuit Family Pack", category: "Snacks & Packaged", retailPrice: 35, wholesalePrice: 29, minBulkQty: 20, stock: 30 },
    { id: 107, name: "Detergent Powder (1 kg)", category: "Household & Personal", retailPrice: 95, wholesalePrice: 82, minBulkQty: 10, stock: 4 }
  ];

  var buyerType = "Retail";
  var cart = [];
  var isOwnerLoggedIn = false;

  function getProducts() {
    try {
      var saved = localStorage.getItem("sgs_products");
      if (saved) {
        var parsed = JSON.parse(saved);
        if (parsed && parsed.length >= 0) return parsed;
      }
    } catch (e) {}
    try {
      localStorage.setItem("sgs_products", JSON.stringify(DEFAULT_PRODUCTS));
    } catch (e) {}
    return DEFAULT_PRODUCTS.slice();
  }

  function saveProducts(list) {
    try {
      localStorage.setItem("sgs_products", JSON.stringify(list));
    } catch (e) {}
  }

  function getOrders() {
    try {
      var parsed = JSON.parse(localStorage.getItem("sgs_orders") || "[]");
      return parsed && parsed.length ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveOrders(list) {
    try {
      localStorage.setItem("sgs_orders", JSON.stringify(list));
    } catch (e) {}
  }

  function setBuyerType(type) {
    buyerType = type;
    cart = [];
    var retailBtn = document.getElementById("tabRetail");
    var wholesaleBtn = document.getElementById("tabWholesale");
    var banner = document.getElementById("modeBanner");

    if (type === "Retail") {
      retailBtn.className = "py-2.5 px-3 rounded-xl text-xs font-bold bg-gray-900 text-white transition";
      wholesaleBtn.className = "py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 text-gray-800 hover:bg-amber-100 transition";
      banner.textContent = "Retail Mode: Ghar baithe order karein ya store se fast pickup chunein.";
    } else {
      wholesaleBtn.className = "py-2.5 px-3 rounded-xl text-xs font-bold bg-amber-400 text-gray-950 transition";
      retailBtn.className = "py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 text-gray-800 hover:bg-amber-100 transition";
      banner.textContent = "Wholesale Mode: Bulk quantity mein order karne par wholesale rate apply hota hai.";
    }

    renderCatalog();
    renderCart();
  }

  function getUnitPrice(product, qty) {
    if (buyerType === "Wholesale" && qty >= (product.minBulkQty || 1)) {
      return product.wholesalePrice;
    }
    return product.retailPrice;
  }

  function renderCatalog() {
    var searchEl = document.getElementById("searchInput");
    var catEl = document.getElementById("categoryFilter");
    var badgeEl = document.getElementById("itemCountBadge");
    var container = document.getElementById("catalogList");

    var query = searchEl && searchEl.value ? searchEl.value.trim().toLowerCase() : "";
    var cat = catEl && catEl.value ? catEl.value : "ALL";

    var allProducts = getProducts();
    var products = [];
    for (var i = 0; i < allProducts.length; i++) {
      var p = allProducts[i];
      var matchesCat = cat === "ALL" || p.category === cat;
      var matchesQuery = !query || p.name.toLowerCase().indexOf(query) !== -1;
      if (matchesCat && matchesQuery) products.push(p);
    }

    if (badgeEl) badgeEl.textContent = products.length + " items";
    if (!container) return;

    if (!products.length) {
      container.innerHTML = '<p class="text-xs text-gray-500">No matching grocery items found.</p>';
      return;
    }

    var html = "";
    for (var j = 0; j < products.length; j++) {
      var item = products[j];
      var outOfStock = item.stock <= 0;
      var displayPrice = buyerType === "Wholesale" ? item.wholesalePrice : item.retailPrice;
      var defaultAddQty = buyerType === "Wholesale" ? Math.max(1, Math.min(item.minBulkQty || 1, item.stock)) : 1;

      html +=
        '<div class="border rounded-xl p-3 flex items-center justify-between gap-3 bg-slate-50/50">' +
          "<div>" +
            '<p class="font-bold text-sm text-gray-900">' + item.name + "</p>" +
            '<p class="text-xs text-gray-500">' + item.category + " • Stock: <b>" + item.stock + "</b></p>" +
            '<p class="text-xs font-semibold text-emerald-700 mt-0.5">' +
              (buyerType === "Wholesale"
                ? "Wholesale: ₹" + item.wholesalePrice + " (Min " + (item.minBulkQty || 1) + ")"
                : "Price: ₹" + item.retailPrice) +
            "</p>" +
          "</div>" +
          '<button type="button" data-add-id="' + item.id + '" data-add-qty="' + defaultAddQty + '"' +
            (outOfStock ? " disabled " : " ") +
            'class="add-cart-btn px-3 py-2 rounded-xl text-xs font-bold shrink-0 ' +
            (outOfStock ? "bg-red-100 text-red-500 cursor-not-allowed" : "bg-gray-900 hover:bg-gray-800 text-white") + '">' +
            (outOfStock ? "Out of Stock" : "Add (₹" + displayPrice + ")") +
          "</button>" +
        "</div>";
    }
    container.innerHTML = html;

    var addBtns = document.querySelectorAll(".add-cart-btn");
    for (var k = 0; k < addBtns.length; k++) {
      addBtns[k].addEventListener("click", function () {
        var pid = Number(this.getAttribute("data-add-id"));
        var qty = Number(this.getAttribute("data-add-qty")) || 1;
        addToCart(pid, qty);
      });
    }
  }

  function addToCart(productId, addQty) {
    var products = getProducts();
    var prod = null;
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === productId) {
        prod = products[i];
        break;
      }
    }
    if (!prod || prod.stock <= 0) return;

    var existing = null;
    for (var j = 0; j < cart.length; j++) {
      if (cart[j].id === productId) {
        existing = cart[j];
        break;
      }
    }

    var nextQty = (existing ? existing.qty : 0) + addQty;
    if (nextQty > prod.stock) {
      alert("Only " + prod.stock + " units available in stock for " + prod.name + ".");
      return;
    }

    if (existing) {
      existing.qty = nextQty;
    } else {
      cart.push({ id: prod.id, name: prod.name, qty: addQty });
    }
    renderCart();
  }

  function changeCartQty(productId, delta) {
    var products = getProducts();
    var prod = null;
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === productId) {
        prod = products[i];
        break;
      }
    }

    var itemIndex = -1;
    for (var j = 0; j < cart.length; j++) {
      if (cart[j].id === productId) {
        itemIndex = j;
        break;
      }
    }
    if (itemIndex === -1 || !prod) return;

    var updatedQty = cart[itemIndex].qty + delta;
    if (updatedQty <= 0) {
      cart.splice(itemIndex, 1);
    } else if (updatedQty > prod.stock) {
      alert("Max available stock is " + prod.stock + ".");
      return;
    } else {
      cart[itemIndex].qty = updatedQty;
    }
    renderCart();
  }

  function clearCart() {
    cart = [];
    renderCart();
  }

  function renderCart() {
    var products = getProducts();
    var container = document.getElementById("cartList");
    var totalEl = document.getElementById("cartTotal");
    var total = 0;

    if (!cart.length) {
      container.innerHTML = '<p class="text-gray-500 text-xs">Cart is empty. Add items from above.</p>';
      if (totalEl) totalEl.textContent = "₹0";
      return;
    }

    var html = "";
    for (var i = 0; i < cart.length; i++) {
      var item = cart[i];
      var prod = null;
      for (var j = 0; j < products.length; j++) {
        if (products[j].id === item.id) {
          prod = products[j];
          break;
        }
      }
      if (!prod) continue;

      var unitPrice = getUnitPrice(prod, item.qty);
      var lineTotal = unitPrice * item.qty;
      total += lineTotal;

      html +=
        '<div class="flex items-center justify-between gap-2 border rounded-xl p-2.5 bg-slate-50">' +
          "<div>" +
            '<p class="font-semibold text-xs text-gray-900">' + prod.name + "</p>" +
            '<p class="text-[11px] text-gray-600">₹' + unitPrice + " × " + item.qty + " = <b>₹" + lineTotal + "</b></p>" +
          "</div>" +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" data-qty-id="' + item.id + '" data-delta="-1" class="qty-step-btn w-7 h-7 rounded-lg bg-white border font-bold">-</button>' +
            '<span class="text-xs font-bold px-1">' + item.qty + "</span>" +
            '<button type="button" data-qty-id="' + item.id + '" data-delta="1" class="qty-step-btn w-7 h-7 rounded-lg bg-white border font-bold">+</button>' +
          "</div>" +
        "</div>";
    }

    container.innerHTML = html;
    if (totalEl) totalEl.textContent = "₹" + total;

    var stepBtns = document.querySelectorAll(".qty-step-btn");
    for (var k = 0; k < stepBtns.length; k++) {
      stepBtns[k].addEventListener("click", function () {
        changeCartQty(Number(this.getAttribute("data-qty-id")), Number(this.getAttribute("data-delta")));
      });
    }
  }

  function placeOrder() {
    var name = document.getElementById("buyerName").value.trim();
    var phone = document.getElementById("buyerPhone").value.trim();
    var note = document.getElementById("buyerNote").value.trim();
    var fulfillment = document.getElementById("orderFulfillment").value;
    var paymentMode = document.getElementById("paymentMode").value;

    if (!cart.length) {
      alert("Please add at least one item to your cart.");
      return;
    }
    if (!name || phone.length < 10) {
      alert("Please enter valid Name and 10-digit Phone Number.");
      return;
    }

    var products = getProducts();
    var totalAmount = 0;
    var orderItems = [];

    for (var i = 0; i < cart.length; i++) {
      var c = cart[i];
      var prod = null;
      for (var j = 0; j < products.length; j++) {
        if (products[j].id === c.id) {
          prod = products[j];
          break;
        }
      }
      if (!prod || prod.stock < c.qty) {
        alert("Insufficient stock for " + c.name + ".");
        renderCatalog();
        return;
      }

      var unitPrice = getUnitPrice(prod, c.qty);
      var lineTotal = unitPrice * c.qty;
      totalAmount += lineTotal;
      prod.stock -= c.qty;

      orderItems.push({
        name: prod.name,
        qty: c.qty,
        unitPrice: unitPrice,
        lineTotal: lineTotal
      });
    }

    saveProducts(products);

    var newOrder = {
      id: Date.now(),
      buyerType: buyerType,
      name: name,
      phone: phone,
      fulfillment: fulfillment,
      paymentMode: paymentMode,
      note: note || "—",
      items: orderItems,
      totalAmount: totalAmount,
      status: "Pending",
      createdAt: new Date().toLocaleString()
    };

    var orders = getOrders();
    orders.unshift(newOrder);
    saveOrders(orders);

    document.getElementById("orderSuccessText").innerHTML =
      "<b>Order #" + newOrder.id + "</b> (" + buyerType + " • " + fulfillment + ") — Total: <b>₹" + totalAmount + "</b> for " + name + " (" + phone + ").";
    document.getElementById("orderSuccessBox").classList.remove("hidden");

    cart = [];
    document.getElementById("buyerName").value = "";
    document.getElementById("buyerPhone").value = "";
    document.getElementById("buyerNote").value = "";

    renderCatalog();
    renderCart();
    if (isOwnerLoggedIn) {
      renderOwnerDashboard();
    }
  }

  function toggleOwnerMode() {
    if (isOwnerLoggedIn) {
      showOwnerDashboard();
    } else {
      document.getElementById("shopView").classList.add("hidden");
      document.getElementById("ownerDashboard").classList.add("hidden");
      document.getElementById("ownerLoginBox").classList.remove("hidden");
      var pinInput = document.getElementById("ownerPinInput");
      if (pinInput) {
        pinInput.value = "";
        pinInput.focus();
      }
    }
  }

  function showShopView() {
    document.getElementById("ownerLoginBox").classList.add("hidden");
    document.getElementById("ownerDashboard").classList.add("hidden");
    document.getElementById("shopView").classList.remove("hidden");
    document.getElementById("ownerModeBtn").textContent = isOwnerLoggedIn ? "Stock Panel" : "Store Stock Login";
    renderCatalog();
    renderCart();
  }

  function loginOwner() {
    var pin = document.getElementById("ownerPinInput").value.trim();
    if (pin === OWNER_PIN) {
      isOwnerLoggedIn = true;
      document.getElementById("ownerPinInput").value = "";
      showOwnerDashboard();
    } else {
      alert("Wrong PIN! Default PIN is 1234.");
    }
  }

  function logoutOwner() {
    isOwnerLoggedIn = false;
    showShopView();
  }

  function showOwnerDashboard() {
    document.getElementById("shopView").classList.add("hidden");
    document.getElementById("ownerLoginBox").classList.add("hidden");
    document.getElementById("ownerDashboard").classList.remove("hidden");
    document.getElementById("ownerModeBtn").textContent = "Store View";
    renderOwnerDashboard();
  }

  function addNewProduct() {
    var name = document.getElementById("newProdName").value.trim();
    var category = document.getElementById("newProdCategory").value;
    var retailPrice = Number(document.getElementById("newProdRetail").value);
    var wholesalePrice = Number(document.getElementById("newProdWholesale").value) || retailPrice;
    var minBulkQty = Number(document.getElementById("newProdMinBulk").value) || 5;
    var stock = Number(document.getElementById("newProdStock").value);

    if (!name || !retailPrice || isNaN(stock)) {
      alert("Please enter Item Name, Retail Price, and Opening Stock.");
      return;
    }

    var list = getProducts();
    list.unshift({
      id: Date.now(),
      name: name,
      category: category,
      retailPrice: retailPrice,
      wholesalePrice: wholesalePrice,
      minBulkQty: minBulkQty,
      stock: Math.max(0, stock)
    });
    saveProducts(list);

    document.getElementById("newProdName").value = "";
    document.getElementById("newProdRetail").value = "";
    document.getElementById("newProdWholesale").value = "";
    document.getElementById("newProdMinBulk").value = "";
    document.getElementById("newProdStock").value = "";

    renderOwnerDashboard();
    alert("Item added to stock!");
  }

  function adjustStock(productId, delta) {
    var list = getProducts();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === productId) {
        list[i].stock = Math.max(0, list[i].stock + delta);
        break;
      }
    }
    saveProducts(list);
    renderOwnerDashboard();
  }

  function updateOrderStatus(orderId, status) {
    var list = getOrders();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === orderId) {
        list[i].status = status;
        break;
      }
    }
    saveOrders(list);
    renderOwnerOrders();
  }

  function renderOwnerDashboard() {
    var products = getProducts();
    var lowItems = [];
    for (var i = 0; i < products.length; i++) {
      if (products[i].stock <= LOW_STOCK_LIMIT) {
        lowItems.push(products[i]);
      }
    }

    var lowBox = document.getElementById("lowStockList");
    if (!lowItems.length) {
      lowBox.innerHTML = '<p class="text-emerald-700">All items have healthy stock (&gt; ' + LOW_STOCK_LIMIT + ").</p>";
    } else {
      var lowHtml = "";
      for (var j = 0; j < lowItems.length; j++) {
        lowHtml += '<p class="text-amber-900">• <b>' + lowItems[j].name + "</b> — Only <b>" + lowItems[j].stock + "</b> left</p>";
      }
      lowBox.innerHTML = lowHtml;
    }

    var stockContainer = document.getElementById("ownerStockList");
    var stockHtml = "";
    for (var k = 0; k < products.length; k++) {
      var p = products[k];
      stockHtml +=
        '<div class="border rounded-xl p-3 flex items-center justify-between gap-2">' +
          "<div>" +
            '<p class="font-bold text-xs">' + p.name + ' <span class="text-gray-500 font-normal">(' + p.category + ")</span></p>" +
            '<p class="text-[11px] text-gray-600">Retail: ₹' + p.retailPrice + " • Wholesale: ₹" + p.wholesalePrice + " (Min " + (p.minBulkQty || 1) + ")</p>" +
          "</div>" +
          '<div class="flex items-center gap-1.5 shrink-0">' +
            '<button type="button" data-stock-id="' + p.id + '" data-delta="-1" class="stock-step-btn w-7 h-7 rounded-lg bg-slate-100 border font-bold">-</button>' +
            '<span class="text-xs font-bold px-2 py-1 rounded-lg ' + (p.stock <= LOW_STOCK_LIMIT ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800") + '">' + p.stock + "</span>" +
            '<button type="button" data-stock-id="' + p.id + '" data-delta="1" class="stock-step-btn w-7 h-7 rounded-lg bg-slate-100 border font-bold">+</button>' +
          "</div>" +
        "</div>";
    }
    stockContainer.innerHTML = stockHtml;

    var stockBtns = document.querySelectorAll(".stock-step-btn");
    for (var m = 0; m < stockBtns.length; m++) {
      stockBtns[m].addEventListener("click", function () {
        adjustStock(Number(this.getAttribute("data-stock-id")), Number(this.getAttribute("data-delta")));
      });
    }

    renderOwnerOrders();
  }

  function renderOwnerOrders() {
    var filter = document.getElementById("orderFilter").value;
    var allOrders = getOrders();
    var orders = [];
    for (var i = 0; i < allOrders.length; i++) {
      if (filter === "ALL" || allOrders[i].buyerType === filter) {
        orders.push(allOrders[i]);
      }
    }

    var container = document.getElementById("ownerOrdersList");
    if (!orders.length) {
      container.innerHTML = '<p class="text-xs text-gray-500">No orders found.</p>';
      return;
    }

    var html = "";
    for (var j = 0; j < orders.length; j++) {
      var o = orders[j];
      var parts = [];
      for (var k = 0; k < o.items.length; k++) {
        parts.push(o.items[k].name + " ×" + o.items[k].qty + " (₹" + o.items[k].lineTotal + ")");
      }
      var itemsText = parts.join(", ");

      html +=
        '<div class="border rounded-xl p-3 space-y-2">' +
          '<div class="flex justify-between items-start gap-2">' +
            "<div>" +
              '<p class="font-bold text-xs">' + o.name + " (" + o.phone + ') • <span class="text-amber-700">' + o.buyerType + "</span></p>" +
              '<p class="text-[11px] text-gray-700">' + o.fulfillment + " • " + o.paymentMode + " • <b>Total: ₹" + o.totalAmount + "</b></p>" +
              '<p class="text-[11px] text-gray-600">Items: ' + itemsText + "</p>" +
              '<p class="text-[11px] text-gray-500">Note: ' + o.note + " • " + o.createdAt + "</p>" +
            "</div>" +
            '<span class="text-[11px] px-2 py-1 rounded-lg bg-slate-100 font-bold shrink-0">' + o.status + "</span>" +
          "</div>" +
          '<div class="flex gap-2 text-xs">' +
            '<button type="button" data-order-id="' + o.id + '" data-status="Packed" class="order-status-btn px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-semibold">Packed</button>' +
            '<button type="button" data-order-id="' + o.id + '" data-status="Completed" class="order-status-btn px-2.5 py-1 rounded-lg bg-emerald-100 text-emer
