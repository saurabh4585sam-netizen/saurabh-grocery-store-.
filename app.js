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
        '<div class="border rounded-xl p-3 space-y-2">' +
          '<div class="flex items-center justify-between gap-2">' +
            "<div>" +
              '<p class="font-bold text-xs">' + it.name + ' <span class="text-amber-700">(' + measureText + ")</span></p>" +
              '<p class="text-[11px] text-gray-600">Pack: <b>' + measureText + "</b> • Stock: <b>" + qtyNum + unitSuffix + "</b></p>" +
            "</div>" +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" data-idx="' + i + '" data-d="-1" class="step-btn w-7 h-7 border rounded-lg font-bold">-</button>' +
              '<button type="button" data-idx="' + i + '" data-d="1" class="step-btn w-7 h-7 border rounded-lg font-bold">+</button>' +
            "</div>" +
          "</div>" +
          '<div class="flex items-center gap-2 pt-1 border-t border-slate-100">' +
            '<button type="button" data-edit-idx="' + i + '" class="edit-item-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 text-gray-900 text-xs font-semibold">Edit</button>' +
            '<button type="button" data-del-idx="' + i + '" class="del-item-btn px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold ml-auto">Delete</button>' +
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
        var idx = Number(this.getAttribute("data-edit-idx"));
        editItem(idx);
      });
    }

    var delBtns = document.querySelectorAll(".del-item-btn");
    for (var m = 0; m < delBtns.length; m++) {
      delBtns[m].addEventListener("click", function () {
        var idx = Number(this.getAttribute("data-del-idx"));
        deleteItem(idx);
      });
    }
  }

  function editItem(idx) {
    var current = items[idx];
    if (!current) return;

    var newName = prompt("Item ka naam:", current.name);
    if (newName === null) return;
    newName = newName.trim();
    if (!newName) {
      alert("Item ka naam khali nahi ho sakta.");
      return;
    }

    var newPackRaw = prompt("Pack size (jaise 1, 5, 500):", current.packSize || 1);
    if (newPackRaw === null) return;
    var newPack = Number(newPackRaw);
    if (isNaN(newPack) || newPack <= 0) {
      alert("Sahi pack size daalein (0 se bada).");
      return;
    }

    var newUnit = prompt("Unit (kg, g, L, mL, pcs, pack, crate, dozen):", current.unit || "pcs");
    if (newUnit === null) return;
    newUnit = newUnit.trim() || "pcs";

    var newQtyRaw = prompt("Stock quantity:", Number(current.qty || 0));
    if (newQtyRaw === null) return;
    var newQty = Number(newQtyRaw);
    if (isNaN(newQty) || newQty < 0) {
      alert("Sahi stock quantity daalein.");
      return;
    }

    items[idx] = {
      name: newName,
      packSize: newPack,
      unit: newUnit,
      qty: newQty
    };
    saveItems();
    renderStock();
  }

  function deleteItem(idx) {
    var target = items[idx];
    if (!target) return;
    var ok = confirm('Kya aap "' + target.name + '" ko delete karna chahte hain?');
    if (!ok) return;

    items.splice(idx, 1);
    saveItems();
    renderStock();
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
