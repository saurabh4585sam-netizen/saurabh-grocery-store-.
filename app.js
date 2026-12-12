(function () {
  var PIN = "1234";
  var items = [];

  try {
    var saved = localStorage.getItem("sgs_step1_items");
    if (saved) items = JSON.parse(saved) || [];
  } catch (e) {
    items = [];
  }

  function saveItems() {
    try {
      localStorage.setItem("sgs_step1_items", JSON.stringify(items));
    } catch (e) {}
  }

  function formatMeasurement(item) {
    var packVal = item.packSize ? item.packSize : 1;
    var unitVal = item.unit ? item.unit : "pcs";
    return packVal + " " + unitVal;
  }

  function updateCounter() {
    var counter = document.getElementById("itemCounter");
    if (counter) {
      counter.textContent = "Saved Stock Items: " + items.length;
    }
  }

  function renderStock() {
    updateCounter();
    var listEl = document.getElementById("stockList");
    if (!listEl) return;

    if (!items.length) {
      listEl.innerHTML = '<p class="text-xs text-gray-500">Abhi koi item add nahi hai. Upar se add karein.</p>';
      return;
    }

    var html = "";
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var measureText = formatMeasurement(it);
      var qtyNum = Number(it.qty || 0);
      var unitSuffix = it.unit === "crate" ? " crates" : it.unit === "pack" ? " packs" : " units";

      html +=
        '<div class="border rounded-xl p-3 flex items-center justify-between gap-2">' +
          "<div>" +
            '<p class="font-bold text-xs">' + it.name + ' <span class="text-amber-700">(' + measureText + ")</span></p>" +
            '<p class="text-[11px] text-gray-600">Pack: <b>' + measureText + "</b> • Stock: <b>" + qtyNum + unitSuffix + "</b></p>" +
          "</div>" +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" data-idx="' + i + '" data-d="-1" class="step-btn w-7 h-7 border rounded-lg font-bold">-</button>' +
            '<button type="button" data-idx="' + i + '" data-d="1" class="step-btn w-7 h-7 border rounded-lg font-bold">+</button>' +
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
  }

  function showPinBox() {
    document.getElementById("homeBox").classList.add("hidden");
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
    updateCounter();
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

    var name = nameEl.value.trim();
    var packSize = Number(packEl.value) || 1;
    var unit = unitEl.value || "kg";
    var qty = Number(qtyEl.value);

    if (!name || isNaN(qty) || qty < 0) {
      alert("Item ka naam aur sahi Stock Qty daalein.");
      return;
    }

    items.unshift({
      name: name,
      packSize: packSize,
      unit: unit,
      qty: qty
    });
    saveItems();

    nameEl.value = "";
    packEl.value = "";
    qtyEl.value = "";
    renderStock();
  }

  document.getElementById("loginToggleBtn").addEventListener("click", showPinBox);
  document.getElementById("pinCancelBtn").addEventListener("click", showHomeBox);
  document.getElementById("pinSubmitBtn").addEventListener("click", checkPin);
  document.getElementById("lockBtn").addEventListener("click", showHomeBox);
  document.getElementById("saveItemBtn").addEventListener("click", addItem);

  updateCounter();
})();
