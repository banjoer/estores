(function () {
  "use strict";

  var E = window.Estores;
  var db = E.load(localStorage);
  var demo = E.getDemo(localStorage);
  var byId = new Map();
  var timers = new Map();
  var openRooms = new Set(["Sala"]);
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var roomsEl = document.getElementById("rooms");
  var heroTitle = document.getElementById("heroTitle");
  var heroSub = document.getElementById("heroSub");
  var ringVal = document.getElementById("ringVal");
  var ring = document.querySelector(".ring");
  var rpcEl = document.getElementById("rpc");
  var toastEl = document.getElementById("toast");
  var modeBtn = document.getElementById("modeBtn");
  var modeLabel = document.getElementById("modeLabel");
  var toastTimer = 0;
  var saveTimer = 0;

  function clamp(n) { return Math.max(0, Math.min(100, Math.round(n))); }

  function stateLabel(b) {
    if (b.target > b.pos) return "a subir";
    if (b.target < b.pos) return "a descer";
    if (b.pos === 0) return "fechado";
    if (b.pos === 100) return "aberto";
    return b.pos + "% aberto";
  }

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { E.save(db, localStorage); }, 220);
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 1900);
  }

  function setRpc(res, action, b) {
    var status = res.demo ? "demo" : (res.ok ? "enviado" : res.reason);
    var url = res.url || (E.commandURL ? E.commandURL(b, action, b.target) : "");
    rpcEl.textContent = status + " · " + url;
  }

  function buildRow(b) {
    var row = document.createElement("div");
    row.className = "blindrow";
    row.dataset.id = b.id;
    row.innerHTML =
      '<div class="bhead"><h4></h4><span class="pos"><span class="v"></span><small>%</small></span></div>' +
      '<p class="bstate"></p>' +
      '<input type="range" min="0" max="100" step="1" aria-label="Posição">' +
      '<div class="acts">' +
        '<button class="up" data-act="open">▲ Abrir</button>' +
        '<button data-act="stop">■ Parar</button>' +
        '<button class="down" data-act="close">▼ Fechar</button>' +
      '</div>';
    row.querySelector("h4").textContent = b.name;
    var slider = row.querySelector("input");
    slider.value = b.pos;
    slider.style.setProperty("--p", b.pos);
    return row;
  }

  function rebuild() {
    timers.forEach(function (t) { clearInterval(t); });
    timers.clear();
    byId.clear();
    roomsEl.innerHTML = "";

    var groups = E.grouped(db.devices);
    if (!groups.length) {
      var empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Ainda não há estores. Abre Dispositivos para adicionar o primeiro.";
      roomsEl.appendChild(empty);
    }

    groups.forEach(function (room) {
      var card = document.createElement("article");
      card.className = "roomcard glassy";
      card.dataset.room = room.name;

      var head = document.createElement("button");
      head.type = "button";
      head.className = "roomhead";
      head.setAttribute("aria-expanded", "false");
      var label = document.createElement("span");
      var h3 = document.createElement("h3");
      h3.textContent = room.name;
      var p = document.createElement("p");
      p.className = "ragg";
      label.appendChild(h3);
      label.appendChild(p);
      var bars = document.createElement("span");
      bars.className = "minibars";
      bars.setAttribute("aria-hidden", "true");
      var chev = document.createElement("span");
      chev.className = "chev";
      chev.textContent = "▾";
      head.appendChild(label);
      head.appendChild(bars);
      head.appendChild(chev);

      var detail = document.createElement("div");
      detail.className = "detail";

      room.devices.forEach(function (b) {
        b.target = typeof b.target === "number" ? b.target : b.pos;
        byId.set(b.id, b);
        var bar = document.createElement("i");
        bar.dataset.for = b.id;
        bars.appendChild(bar);
        detail.appendChild(buildRow(b));
      });

      card.appendChild(head);
      card.appendChild(detail);
      if (openRooms.has(room.name)) {
        card.classList.add("open");
        head.setAttribute("aria-expanded", "true");
      }
      roomsEl.appendChild(card);
    });

    var countEl = document.getElementById("deviceCount");
    if (countEl) {
      countEl.textContent = db.devices.length + " estores · " + E.grouped(db.devices).length + " divisões";
    }

    renderAll();
    applyMode();
  }

  function updateBlind(b) {
    var row = document.querySelector('.blindrow[data-id="' + b.id + '"]');
    if (!row) return;
    var slider = row.querySelector("input");
    row.querySelector(".v").textContent = b.pos;
    row.querySelector(".bstate").textContent = stateLabel(b);
    if (document.activeElement !== slider) slider.value = b.pos;
    slider.style.setProperty("--p", b.pos);
    var bar = document.querySelector('.minibars i[data-for="' + b.id + '"]');
    if (bar) bar.style.setProperty("--v", b.pos);
  }

  function updateAggregates() {
    var sum = 0, count = 0, open = 0;
    byId.forEach(function (b) {
      sum += b.pos; count++;
      if (b.pos > 0) open++;
    });
    var avg = count ? Math.round(sum / count) : 0;
    ringVal.textContent = avg + "%";
    ring.style.setProperty("--p", avg);

    if (open === 0) heroTitle.textContent = "A casa está fechada";
    else if (open === count) heroTitle.textContent = "A casa está toda aberta";
    else heroTitle.textContent = "A casa está " + avg + "% aberta";

    E.grouped(db.devices).forEach(function (room) {
      var card = document.querySelector('.roomcard[data-room="' + room.name + '"]');
      if (!card) return;
      var rs = 0, ro = 0;
      room.devices.forEach(function (b) { rs += b.pos; if (b.pos > 0) ro++; });
      var ravg = Math.round(rs / room.devices.length);
      card.querySelector(".ragg").textContent = ro + "/" + room.devices.length + " abertos · " + ravg + "%";
    });

    var top = null, topAvg = -1;
    E.grouped(db.devices).forEach(function (room) {
      var a = Math.round(room.devices.reduce(function (s, b) { return s + b.pos; }, 0) / room.devices.length);
      if (a > topAvg) { topAvg = a; top = room; }
    });
    heroSub.textContent = count
      ? open + " de " + count + " estores abertos" + (top ? " · " + top.name + " " + Math.max(0, topAvg) + "%" : "")
      : "Abre Dispositivos para adicionar o primeiro";
  }

  function renderAll() {
    byId.forEach(updateBlind);
    updateAggregates();
  }

  function step(b) {
    if (b.pos === b.target) {
      clearInterval(timers.get(b.id));
      timers.delete(b.id);
      updateBlind(b);
      updateAggregates();
      persist();
      return;
    }
    var dir = b.target > b.pos ? 1 : -1;
    b.pos = clamp(b.pos + dir * 4);
    if ((dir > 0 && b.pos > b.target) || (dir < 0 && b.pos < b.target)) b.pos = b.target;
    updateBlind(b);
    updateAggregates();
    if (b.pos === b.target) {
      clearInterval(timers.get(b.id));
      timers.delete(b.id);
      persist();
    }
  }

  function setTarget(b, target) {
    b.target = clamp(target);
    clearInterval(timers.get(b.id));
    timers.delete(b.id);
    if (reduce || b.target === b.pos) {
      b.pos = b.target;
      updateBlind(b);
      updateAggregates();
      persist();
    } else {
      timers.set(b.id, setInterval(function () { step(b); }, 80));
    }
  }

  async function run(b, action, pos, revertPos) {
    var target = action === "open" ? 100 : action === "close" ? 0 : action === "position" ? clamp(pos) : b.pos;
    var prev = typeof revertPos === "number" ? revertPos : b.pos;
    var res = await E.send(b, action, { demo: demo, pos: target });
    setRpc(res, action, b);
    if (!res.ok) {
      if (action !== "stop") {
        b.pos = prev;
        b.target = prev;
        updateBlind(b);
        updateAggregates();
      }
      toast(E.reasonText(res.reason));
      return false;
    }
    if (action === "stop") {
      b.target = b.pos;
      updateBlind(b);
      updateAggregates();
      persist();
      return true;
    }
    setTarget(b, target);
    return true;
  }

  function runMany(targetFor) {
    var jobs = db.devices.map(function (b) {
      var target = targetFor(b);
      var action = target === 100 ? "open" : target === 0 ? "close" : "position";
      return run(b, action, target, b.pos);
    });
    return Promise.all(jobs);
  }

  function applyMode() {
    modeLabel.textContent = demo ? "Demo" : "Real";
    modeBtn.classList.toggle("demo", demo);
    modeBtn.title = demo ? "Comandos simulados" : "Comandos reais";
  }

  var settings = window.EstoresSettings.mount({
    id: "settings",
    onChange: function (newDb) { db = newDb; rebuild(); },
    onMode: function (value) { demo = value; applyMode(); },
    toast: toast
  });

  document.getElementById("settingsBtn").addEventListener("click", function () { settings.open(); });

  modeBtn.addEventListener("click", function () {
    demo = !demo;
    E.setDemo(demo, localStorage);
    applyMode();
    toast(demo ? "Modo demo ligado" : "Comandos reais ligados");
  });

  document.addEventListener("click", function (ev) {
    var head = ev.target.closest(".roomhead");
    if (head) {
      var card = head.closest(".roomcard");
      var name = card.dataset.room;
      var open = card.classList.toggle("open");
      head.setAttribute("aria-expanded", String(open));
      if (open) openRooms.add(name);
      else openRooms.delete(name);
      return;
    }

    var actBtn = ev.target.closest("[data-act]");
    if (actBtn) {
      var row = actBtn.closest(".blindrow");
      var b = byId.get(row.dataset.id);
      run(b, actBtn.dataset.act, b.pos, b.pos);
      return;
    }

    var tile = ev.target.closest("[data-scene]");
    if (tile) {
      var scene = tile.dataset.scene;
      if (scene === "all-open" || scene === "all-close") {
        var target = scene === "all-open" ? 100 : 0;
        runMany(function () { return target; });
        toast(target ? "A abrir os estores" : "A fechar os estores");
      } else if (scene === "manha") {
        runMany(function (b) { return b.room === "Corredor" ? 0 : 100; });
        toast("Manhã · a casa a abrir");
      } else if (scene === "cinema") {
        runMany(function (b) { return b.room === "Sala" ? 15 : 0; });
        toast("Cinema · sala a 15%");
      }
      return;
    }

    var sw = ev.target.closest(".switch");
    if (sw) {
      var on = sw.getAttribute("aria-checked") === "true";
      sw.setAttribute("aria-checked", String(!on));
      toast((sw.getAttribute("aria-label") || "Automação") + (on ? " desligada" : " ligada"));
      return;
    }

    var nav = ev.target.closest("[data-nav]");
    if (nav) {
      document.querySelectorAll(".nav button").forEach(function (btn) { btn.classList.remove("on"); });
      nav.classList.add("on");
      var id = nav.dataset.nav;
      if (id === "top") window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      else document.getElementById(id).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  });

  document.addEventListener("input", function (ev) {
    if (ev.target.matches('.blindrow input[type="range"]')) {
      var row = ev.target.closest(".blindrow");
      var b = byId.get(row.dataset.id);
      if (!b._dragging) { b._revert = b.pos; b._dragging = true; }
      clearInterval(timers.get(b.id));
      timers.delete(b.id);
      b.pos = Number(ev.target.value);
      b.target = b.pos;
      ev.target.style.setProperty("--p", b.pos);
      updateBlind(b);
      updateAggregates();
    }
  });

  document.addEventListener("change", function (ev) {
    if (ev.target.matches('.blindrow input[type="range"]')) {
      var row = ev.target.closest(".blindrow");
      var b = byId.get(row.dataset.id);
      var revert = typeof b._revert === "number" ? b._revert : b.pos;
      b._dragging = false;
      run(b, "position", b.pos, revert);
    }
  });

  rebuild();

  if (window.location.search.indexOf("settings=add") !== -1) settings.openAdd();
  else if (window.location.search.indexOf("settings") !== -1) settings.open();
})();
