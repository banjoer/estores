(function () {
  "use strict";

  var E = window.Estores;

  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function mount(opts) {
    opts = opts || {};
    var dlg = document.getElementById(opts.id || "settings");
    if (!dlg || !E) return { open: function () {}, close: function () {} };

    dlg.innerHTML =
      '<div class="sheet-panel">' +
        '<div class="sheet-head">' +
          '<div><p class="sheet-kicker">Shelly · JSON-RPC</p><h2 id="sheetTitle">Dispositivos</h2></div>' +
          '<button class="sheet-x" type="button" aria-label="Fechar">×</button>' +
        '</div>' +
        '<div class="sheet-banner" id="sheetBanner"></div>' +
        '<div class="sheet-mode">' +
          '<div><strong>Simular comandos</strong><small>Demo sem rede</small></div>' +
          '<button class="switch" type="button" role="switch" id="demoSwitch" aria-checked="false" aria-label="Simular comandos"><span class="sr-only">Simular comandos</span></button>' +
        '</div>' +
        '<div class="sheet-list" id="sheetList"></div>' +
        '<form class="sheet-form" id="sheetForm" hidden novalidate>' +
          '<button class="linkbtn" type="button" id="backBtn">‹ Voltar à lista</button>' +
          '<label class="field"><span>Nome</span><input id="fName" maxlength="60" autocomplete="off" placeholder="Ex.: Sacada pequena" required></label>' +
          '<label class="field"><span>Divisão</span><input id="fRoom" list="roomOptions" maxlength="40" autocomplete="off" placeholder="Ex.: Sala" required></label>' +
          '<datalist id="roomOptions"></datalist>' +
          '<div class="field-row">' +
            '<label class="field"><span>IP</span><input id="fIp" inputmode="decimal" autocomplete="off" placeholder="192.168.1.100" required></label>' +
            '<label class="field"><span>Canal</span><input id="fChannel" type="number" min="0" max="15" step="1" value="0" inputmode="numeric"></label>' +
          '</div>' +
          '<p class="hint">Os IPs começam em 192.168.1.100. O canal só muda se um Shelly controlar mais do que um estore.</p>' +
          '<p class="form-msg" id="formMsg" role="status"></p>' +
          '<div class="form-actions">' +
            '<button class="btn ghost" type="button" id="testBtn">Testar</button>' +
            '<button class="btn primary" type="submit" id="saveBtn">Guardar</button>' +
          '</div>' +
          '<button class="btn danger" type="button" id="delBtn">Eliminar estore</button>' +
        '</form>' +
        '<div class="sheet-actions" id="sheetActions">' +
          '<button class="btn primary span2" type="button" id="addBtn">Adicionar estore</button>' +
          '<button class="btn ghost" type="button" id="resetBtn">Repor demo</button>' +
          '<button class="btn ghost" type="button" id="resetHomeBtn">Repor casa</button>' +
        '</div>' +
      '</div>';

    var title = dlg.querySelector("#sheetTitle");
    var listEl = dlg.querySelector("#sheetList");
    var formEl = dlg.querySelector("#sheetForm");
    var actionsEl = dlg.querySelector("#sheetActions");
    var banner = dlg.querySelector("#sheetBanner");
    var demoSwitch = dlg.querySelector("#demoSwitch");
    var roomOptions = dlg.querySelector("#roomOptions");
    var formMsg = dlg.querySelector("#formMsg");
    var fName = dlg.querySelector("#fName");
    var fRoom = dlg.querySelector("#fRoom");
    var fIp = dlg.querySelector("#fIp");
    var fChannel = dlg.querySelector("#fChannel");
    var delBtn = dlg.querySelector("#delBtn");
    var testBtn = dlg.querySelector("#testBtn");

    var db = E.load(localStorage);
    var editingId = null;
    var lastRoom = "Sala";

    function toast(msg) {
      if (typeof opts.toast === "function") opts.toast(msg);
    }

    function bannerText() {
      if (E.getDemo(localStorage)) {
        return "<strong>Modo demo.</strong> Os botões animam e mostram o comando, mas não enviam nada.";
      }
      if (window.location.protocol === "https:") {
        return "<strong>Atenção:</strong> HTTPS bloqueia pedidos para IPs locais. Serve a app por HTTP na rede local (ex.: <code>python3 -m http.server 8080</code>).";
      }
      return "<strong>Comandos reais.</strong> Pedidos HTTP diretos aos Shelly na rede local.";
    }

    function refreshMode() {
      var demo = E.getDemo(localStorage);
      demoSwitch.setAttribute("aria-checked", String(demo));
      banner.innerHTML = bannerText();
    }

    function roomNames() {
      var names = [];
      E.ROOM_ORDER.forEach(function (r) { if (names.indexOf(r) === -1) names.push(r); });
      db.devices.forEach(function (d) { if (names.indexOf(d.room) === -1) names.push(d.room); });
      return names;
    }

    function fillRooms() {
      roomOptions.innerHTML = "";
      roomNames().forEach(function (name) {
        var option = document.createElement("option");
        option.value = name;
        roomOptions.appendChild(option);
      });
    }

    function renderList() {
      listEl.innerHTML = "";
      if (!db.devices.length) {
        listEl.appendChild(h("div", "sheet-empty", "Ainda não há estores. Adiciona o primeiro."));
        return;
      }
      db.devices.forEach(function (d) {
        var row = document.createElement("button");
        row.type = "button";
        row.className = "devrow";
        var meta = h("span", "devmeta");
        meta.appendChild(h("strong", null, d.name));
        meta.appendChild(h("small", null, d.room + " · " + d.ip + (Number(d.channel) ? " · canal " + d.channel : "")));
        row.appendChild(meta);
        row.appendChild(h("span", "devpos", Math.round(d.pos || 0) + "%"));
        row.appendChild(h("span", "chev", "›"));
        row.addEventListener("click", function () { showForm(d.id); });
        listEl.appendChild(row);
      });
    }

    function showList() {
      editingId = null;
      title.textContent = "Dispositivos";
      formEl.hidden = true;
      listEl.hidden = false;
      actionsEl.hidden = false;
      renderList();
      refreshMode();
    }

    function showForm(id) {
      editingId = id || null;
      var d = id ? db.devices.filter(function (x) { return x.id === id; })[0] : null;
      title.textContent = d ? "Editar estore" : "Novo estore";
      listEl.hidden = true;
      actionsEl.hidden = true;
      formEl.hidden = false;
      fName.value = d ? d.name : "";
      fRoom.value = d ? d.room : lastRoom;
      fIp.value = d ? d.ip : E.nextIP(db.devices);
      fChannel.value = d ? d.channel : 0;
      delBtn.hidden = !d;
      formMsg.textContent = "";
      formMsg.className = "form-msg";
      fillRooms();
      refreshMode();
      fName.focus();
      fName.select();
    }

    function msg(text, ok) {
      formMsg.textContent = text;
      formMsg.className = "form-msg " + (ok ? "ok" : "bad");
    }

    function validate() {
      var name = fName.value.trim();
      var room = fRoom.value.trim();
      var ip = fIp.value.trim();
      var channel = Number(fChannel.value);
      if (!name) { msg("Dá um nome ao estore.", false); fName.focus(); return null; }
      if (!room) { msg("Indica a divisão.", false); fRoom.focus(); return null; }
      if (!E.validIP(ip)) { msg("IP inválido. Ex.: 192.168.1.100.", false); fIp.focus(); return null; }
      if (!Number.isInteger(channel) || channel < 0 || channel > 15) {
        msg("Canal entre 0 e 15.", false); fChannel.focus(); return null;
      }
      var duplicate = db.devices.some(function (d) {
        return d.id !== editingId && d.ip === ip && Number(d.channel) === channel;
      });
      if (duplicate && !window.confirm("Já existe um estore neste IP e canal. Guardar mesmo assim?")) return null;
      return { name: name, room: room, ip: ip, channel: channel };
    }

    dlg.querySelector(".sheet-x").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (ev) {
      if (ev.target === dlg) dlg.close();
    });

    dlg.querySelector("#addBtn").addEventListener("click", function () { showForm(null); });
    dlg.querySelector("#backBtn").addEventListener("click", showList);

    dlg.querySelector("#resetBtn").addEventListener("click", function () {
      if (!window.confirm("Repor os 9 estores demo? Os dispositivos atuais são substituídos.")) return;
      db = { version: 1, devices: E.cloneDefaults() };
      E.save(db, localStorage);
      if (typeof opts.onChange === "function") opts.onChange(db);
      showList();
      toast("Demo reposto");
    });

    dlg.querySelector("#resetHomeBtn").addEventListener("click", function () {
      if (!window.confirm("Repor casa? Apaga os dispositivos atuais e cria 4 estores: Sala, Quarto Júlia, Quarto Pais e Cozinha, em 192.168.1.100.")) return;
      db = { version: 1, devices: E.cloneHome() };
      E.save(db, localStorage);
      if (typeof opts.onChange === "function") opts.onChange(db);
      showList();
      toast("Casa reposta");
    });

    demoSwitch.addEventListener("click", function () {
      var next = demoSwitch.getAttribute("aria-checked") !== "true";
      E.setDemo(next, localStorage);
      demoSwitch.setAttribute("aria-checked", String(next));
      banner.innerHTML = bannerText();
      if (typeof opts.onMode === "function") opts.onMode(next);
    });

    formEl.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = validate();
      if (!data) return;
      if (editingId) {
        var existing = db.devices.filter(function (d) { return d.id === editingId; })[0];
        if (existing) {
          existing.name = data.name;
          existing.room = data.room;
          existing.ip = data.ip;
          existing.channel = data.channel;
        }
        lastRoom = data.room;
        E.save(db, localStorage);
        if (typeof opts.onChange === "function") opts.onChange(db);
        dlg.close();
        toast("Estore atualizado");
        return;
      }
      db.devices.push({
        id: E.uid(),
        name: data.name,
        room: data.room,
        ip: data.ip,
        channel: data.channel,
        pos: 0
      });
      lastRoom = data.room;
      E.save(db, localStorage);
      if (typeof opts.onChange === "function") opts.onChange(db);
      dlg.close();
      toast("Estore adicionado");
    });

    delBtn.addEventListener("click", function () {
      if (!editingId) return;
      var d = db.devices.filter(function (x) { return x.id === editingId; })[0];
      if (!d) return;
      if (!window.confirm('Eliminar "' + d.name + '"?')) return;
      db.devices = db.devices.filter(function (x) { return x.id !== editingId; });
      E.save(db, localStorage);
      if (typeof opts.onChange === "function") opts.onChange(db);
      dlg.close();
      toast("Estore eliminado");
    });

    testBtn.addEventListener("click", async function () {
      var ip = fIp.value.trim();
      if (!E.validIP(ip)) { msg("IP inválido. Ex.: 192.168.1.100.", false); return; }
      testBtn.disabled = true;
      msg("A testar " + ip + "…", true);
      var res = await E.probe({ ip: ip });
      testBtn.disabled = false;
      if (res.ok) {
        if (res.info) {
          msg("Respondeu: " + (res.info.model || res.info.id || "Shelly") + ".", true);
        } else {
          msg("O IP respondeu (leitura bloqueada por CORS).", true);
        }
      } else {
        msg(E.reasonText(res.reason), false);
      }
    });

    refreshMode();

    return {
      open: function () {
        db = E.load(localStorage);
        showList();
        if (typeof dlg.showModal === "function") dlg.showModal();
        else dlg.setAttribute("open", "");
      },
      openAdd: function () {
        db = E.load(localStorage);
        title.textContent = "Novo estore";
        listEl.hidden = true;
        actionsEl.hidden = true;
        formEl.hidden = false;
        if (typeof dlg.showModal === "function") dlg.showModal();
        else dlg.setAttribute("open", "");
        showForm(null);
      },
      close: function () { dlg.close(); }
    };
  }

  window.EstoresSettings = { mount: mount };
})();
