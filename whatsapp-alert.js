(function () {
  var WA_KEY = "sgs_owner_whatsapp";

  function cleanDigits(text) {
    var s = String(text || "");
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c >= "0" && c <= "9") out += c;
    }
    return out;
  }

  function getSavedWa() {
    try {
      return cleanDigits(localStorage.getItem(WA_KEY) || "").slice(-10);
    } catch (e) {
      return "";
    }
  }

  function saveWa() {
    var inp = document.getElementById("ownerWaInput");
    if (!inp) return;
    var num = cleanDigits(inp.value).slice(-10);
    if (num.length !== 10) {
      alert("10-digit WhatsApp number daalein.");
      return;
    }
    try {
      localStorage.setItem(WA_KEY, num);
    } catch (e) {}
    alert("WhatsApp number save ho gaya: +91 " + num);
  }

  function openOrderWhatsapp() {
    var orders = [];
    try {
      orders = JSON.parse(localStorage.getItem("sgs_step3_orders") || "[]") || [];
    } catch (e) {
      orders = [];
    }
    if (!orders.length) {
      alert("Pehle order place karein.");
      return;
    }
    var o = orders[0];
    var msg =
      "*SAURABH GROCERY STORE - ORDER*\n" +
      "Mode: " + o.mode + " (" + o.type + ")\n" +
      "Customer: " + o.name + " (" + o.phone + ")\n" +
      "Items: " + o.itemsSummary + "\n" +
      "Total: Rs." + o.total;

    var wa = getSavedWa();
    var url = wa
      ? "https://wa.me/91" + wa + "?text=" + encodeURIComponent(msg)
      : "https://wa.me/?text=" + encodeURIComponent(msg);

    window.open(url, "_blank", "noopener,noreferrer");
  }

  window.addEventListener("load", function () {
    var waInp = document.getElementById("ownerWaInput");
    var saved = getSavedWa();
    if (waInp && saved) waInp.value = saved;

    var saveBtn = document.getElementById("saveWaBtn");
    if (saveBtn) saveBtn.addEventListener("click", saveWa);

    var sendBtn = document.getElementById("openWaOrderBtn");
    if (sendBtn) sendBtn.addEventListener("click", openOrderWhatsapp);
  });
})();
