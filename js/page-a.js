(function () {
  "use strict";

  var E = window.Estores;
  var db = E.load(localStorage);
  var demo = E.getDemo(localStorage);
  var byId = new Map();
  var timers = new Map();
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var roomsEl = document.getElementById("rooms");
  var aggEl = document.getElementById("agg");
  var ringEl = document.getElementById("ring");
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

  function buildCard(b) {
    var art = document.createElement("article");
    art.className = "blind";
    art.dataset.id = b.id;
    art.innerHTML =
      '<div class="bhead">' +
        '<div class="bname"><h3></h3><p class="roomtag"></p></div>' +
        '<div class="bpos"><span class="num"></span><span class="sign">%</span><span class="bstate"></span></div>' +
      '</div>' +
      '<input type="range" min="0" max="100" step="1" aria-label="Posição">' +
      '<div class="bactions">' +
        '<button class="up" data-act="open" aria-label="Abrir">▲ <span>Abrir</span></button>' +
        '<button data-act="stop" aria-label="Parar">■ <span>Parar</span></button>' +
        '<button class="down" data-act="close" aria-label="Fechar">▼ <span>Fechar</span></button>' +
      '</div>';
    art.querySelector("h3").textContent = b.name;
    art.querySelector(".roomtag").textContent = b.room;
    var slider = art.querySelector("input");
    slider.value = b.pos;
    slider.style.setProperty("--p", b.pos);
    return art;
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
      var section = document.createElement("section");
      section.className = "room";
      section.dataset.room = room.name;
      section.innerHTML = '<div class="room-head"><h2></h2><span class="roomagg"></span></div><div class="blinds"></div>';
      section.querySelector("h2").textContent = room.name;
      var list = section.querySelector(".blinds");
      room.devices.forEach(function (b) {
        b.target = typeof b.target === "number" ? b.target : b.pos;
        byId.set(b.id, b);
        list.appendChild(buildCard(b));
      });
      roomsEl.appendChild(section);
    });

    renderAll();
    applyMode();
  }

  function updateBlind(b) {
    var el = document.querySelector('.blind[data-id="' + b.id + '"]');
    if (!el) return;
    var slider = el.querySelector("input");
    el.querySelector(".num").textContent = b.pos;
    el.querySelector(".bstate").textContent = stateLabel(b);
    if (document.activeElement !== slider) slider.value = b.pos;
    slider.style.setProperty("--p", b.pos);
  }

  function updateAggregates() {
    var sum = 0, count = 0, open = 0;
    byId.forEach(function (b) {
      sum += b.pos; count++;
      if (b.pos > 0) open++;
    });
    var avg = count ? Math.round(sum / count) : 0;
    aggEl.textContent = count ? open + " de " + count + " abertos" : "Sem estores";
    ringEl.style.setProperty("--p", avg);
    ringEl.dataset.label = avg + "%";

    E.grouped(db.devices).forEach(function (room) {
      var section = document.querySelector('.room[data-room="' + room.name + '"]');
      if (!section) return;
      var rs = 0, ro = 0;
      room.devices.forEach(function (b) { rs += b.pos; if (b.pos > 0) ro++; });
      var ravg = Math.round(rs / room.devices.length);
      section.querySelector(".roomagg").textContent = ro + "/" + room.devices.length + " abertos · " + ravg + "%";
    });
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
    var actBtn = ev.target.closest("[data-act]");
    if (actBtn) {
      var art = actBtn.closest(".blind");
      var b = byId.get(art.dataset.id);
      var act = actBtn.dataset.act;
      run(b, act, b.pos, b.pos);
      return;
    }

    var globalBtn = ev.target.closest("[data-global]");
    if (globalBtn) {
      var g = globalBtn.dataset.global;
      if (g === "stop") {
        db.devices.forEach(function (b) { run(b, "stop", b.pos, b.pos); });
        toast("Parados");
      } else {
        runMany(function () { return g === "open" ? 100 : 0; });
        toast(g === "open" ? "A abrir os estores" : "A fechar os estores");
      }
      return;
    }

    var sceneBtn = ev.target.closest("[data-scene]");
    if (sceneBtn) {
      var scene = sceneBtn.dataset.scene;
      runMany(function (b) {
        if (scene === "manha") return b.room === "Corredor" ? 0 : 100;
        if (scene === "cinema") return b.room === "Sala" ? 15 : 0;
        return 0;
      });
      document.querySelectorAll(".scene").forEach(function (el) { el.classList.remove("on"); });
      sceneBtn.classList.add("on");
      toast("Cenário aplicado");
      return;
    }

    var sw = ev.target.closest(".switch");
    if (sw) {
      var on = sw.getAttribute("aria-checked") === "true";
      sw.setAttribute("aria-checked", String(!on));
      toast((sw.getAttribute("aria-label") || "Automação") + (on ? " desligada" : " ligada"));
      return;
    }

    if (ev.target.closest("#copyLog")) {
      navigator.clipboard.writeText(rpcEl.textContent).then(function () { toast("Comando copiado"); }).catch(function () {});
    }
  });

  document.addEventListener("input", function (ev) {
    if (ev.target.matches('.blind input[type="range"]')) {
      var art = ev.target.closest(".blind");
      var b = byId.get(art.dataset.id);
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
    if (ev.target.matches('.blind input[type="range"]')) {
      var art = ev.target.closest(".blind");
      var b = byId.get(art.dataset.id);
      var revert = typeof b._revert === "number" ? b._revert : b.pos;
      b._dragging = false;
      run(b, "position", b.pos, revert);
    }
  });

  rebuild();

  if (window.location.search.indexOf("settings=add") !== -1) settings.openAdd();
  else if (window.location.search.indexOf("settings") !== -1) settings.open();
})();
