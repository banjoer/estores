(function (root) {
  "use strict";

  var KEY = "estores.v1";
  var DEMO_KEY = "estores.demo";
  var ROOM_ORDER = ["Sala", "Quarto", "Cozinha", "Escritório", "Corredor"];

  var DEFAULTS = [
    { name: "Sacada pequena", room: "Sala", ip: "192.168.1.100", channel: 0, pos: 60 },
    { name: "Sacada grande", room: "Sala", ip: "192.168.1.101", channel: 0, pos: 35 },
    { name: "Estore pequeno", room: "Sala", ip: "192.168.1.102", channel: 0, pos: 100 },
    { name: "Janela", room: "Quarto", ip: "192.168.1.103", channel: 0, pos: 0 },
    { name: "Varanda", room: "Quarto", ip: "192.168.1.104", channel: 0, pos: 0 },
    { name: "Janela", room: "Cozinha", ip: "192.168.1.105", channel: 0, pos: 100 },
    { name: "Porta", room: "Cozinha", ip: "192.168.1.106", channel: 0, pos: 0 },
    { name: "Janela", room: "Escritório", ip: "192.168.1.107", channel: 0, pos: 45 },
    { name: "Topo", room: "Corredor", ip: "192.168.1.108", channel: 0, pos: 0 }
  ];

  var HOME_DEFAULTS = [
    { name: "Estore", room: "Sala", ip: "192.168.1.100", channel: 0, pos: 0 },
    { name: "Estore", room: "Quarto Júlia", ip: "192.168.1.100", channel: 1, pos: 0 },
    { name: "Estore", room: "Quarto Pais", ip: "192.168.1.100", channel: 2, pos: 0 },
    { name: "Estore", room: "Cozinha", ip: "192.168.1.100", channel: 3, pos: 0 }
  ];

  function uid() {
    return "d" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  }

  function cloneDefaults() {
    return DEFAULTS.map(function (d, i) {
      return { id: "demo-" + i, name: d.name, room: d.room, ip: d.ip, channel: d.channel, pos: d.pos };
    });
  }

  function cloneHome() {
    return HOME_DEFAULTS.map(function (d, i) {
      return { id: "home-" + i, name: d.name, room: d.room, ip: d.ip, channel: d.channel, pos: d.pos };
    });
  }

  function validIP(value) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(value || "").trim());
    if (!m) return false;
    return m.slice(1).every(function (part) {
      var n = Number(part);
      return n >= 0 && n <= 255;
    });
  }

  function nextIP(devices) {
    var used = new Set((devices || []).map(function (d) { return d.ip; }));
    for (var i = 100; i <= 199; i++) {
      var ip = "192.168.1." + i;
      if (!used.has(ip)) return ip;
    }
    return "192.168.1.100";
  }

  function normalize(device) {
    var d = device || {};
    return {
      id: d.id || uid(),
      name: String(d.name || "Estore").slice(0, 60),
      room: String(d.room || "Sala").slice(0, 40),
      ip: validIP(d.ip) ? String(d.ip).trim() : "192.168.1.100",
      channel: Math.max(0, Math.min(15, Number(d.channel) || 0)),
      pos: Math.max(0, Math.min(100, Math.round(Number(d.pos) || 0)))
    };
  }

  function normalizeDb(db) {
    return {
      version: 1,
      devices: (db && Array.isArray(db.devices) ? db.devices : cloneDefaults()).map(normalize)
    };
  }

  function load(storage) {
    try {
      var raw = storage.getItem(KEY);
      if (!raw) return normalizeDb(null);
      return normalizeDb(JSON.parse(raw));
    } catch (e) {
      return normalizeDb(null);
    }
  }

  function save(db, storage) {
    try {
      storage.setItem(KEY, JSON.stringify(normalizeDb(db)));
      return true;
    } catch (e) {
      return false;
    }
  }

  function grouped(devices) {
    var map = new Map();
    (devices || []).forEach(function (d) {
      if (!map.has(d.room)) map.set(d.room, []);
      map.get(d.room).push(d);
    });
    var names = Array.from(map.keys());
    names.sort(function (a, b) {
      var ia = ROOM_ORDER.indexOf(a);
      var ib = ROOM_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return names.map(function (name) {
      return { name: name, devices: map.get(name) };
    });
  }

  function commandURL(device, action, pos) {
    var methods = {
      open: "Cover.Open",
      close: "Cover.Close",
      stop: "Cover.Stop",
      position: "Cover.GoToPosition"
    };
    var method = methods[action];
    if (!method) throw new Error("unknown action: " + action);
    var q = new URLSearchParams();
    q.set("id", String(Number(device.channel) || 0));
    if (action === "position") {
      q.set("pos", String(Math.max(0, Math.min(100, Math.round(Number(pos) || 0)))));
    }
    return "http://" + device.ip + "/rpc/" + method + "?" + q.toString();
  }

  function isLocalHost(hostname) {
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || /\.local$/i.test(hostname);
  }

  function defaultDemo() {
    try {
      // Real commands need a plain HTTP page: HTTPS blocks local IPs (mixed
      // content) and file:// has no stable origin for LAN requests.
      return !(root.location && root.location.protocol === "http:");
    } catch (e) {
      return true;
    }
  }

  function getDemo(storage) {
    try {
      var v = storage.getItem(DEMO_KEY);
      return v === null ? defaultDemo() : v === "1";
    } catch (e) {
      return defaultDemo();
    }
  }

  function setDemo(value, storage) {
    try {
      storage.setItem(DEMO_KEY, value ? "1" : "0");
    } catch (e) { /* ignore */ }
  }

  function mixedContent() {
    try {
      return root.location && root.location.protocol === "https:" && !isLocalHost(root.location.hostname);
    } catch (e) {
      return false;
    }
  }

  async function send(device, action, opts) {
    opts = opts || {};
    var url = commandURL(device, action, opts.pos);
    if (opts.demo === true) {
      await new Promise(function (resolve) { setTimeout(resolve, opts.delay || 160); });
      return { ok: true, demo: true, url: url };
    }
    if (mixedContent()) {
      return { ok: false, reason: "mixed-content", url: url };
    }
    if (typeof root.fetch !== "function") {
      return { ok: false, reason: "no-fetch", url: url };
    }
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, opts.timeout || 2500) : 0;
    try {
      await root.fetch(url, {
        mode: "no-cors",
        cache: "no-store",
        credentials: "omit",
        signal: controller ? controller.signal : undefined
      });
      return { ok: true, url: url, opaque: true };
    } catch (err) {
      return {
        ok: false,
        reason: "network",
        url: url,
        error: String((err && err.message) || err)
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function probe(device, opts) {
    opts = opts || {};
    var url = "http://" + device.ip + "/rpc/Shelly.GetDeviceInfo";
    if (mixedContent()) return { ok: false, reason: "mixed-content", url: url };
    if (typeof root.fetch !== "function") return { ok: false, reason: "no-fetch", url: url };

    function attempt(mode) {
      var controller = typeof AbortController === "function" ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, opts.timeout || 2500) : 0;
      return root.fetch(url, {
        mode: mode,
        cache: "no-store",
        credentials: "omit",
        signal: controller ? controller.signal : undefined
      }).then(function (res) {
        if (mode === "cors" && res.ok) {
          return res.json().then(function (info) { return { ok: true, url: url, info: info }; });
        }
        return { ok: true, url: url, opaque: true };
      }).finally(function () {
        if (timer) clearTimeout(timer);
      });
    }

    try {
      return await attempt("cors");
    } catch (e1) {
      try {
        return await attempt("no-cors");
      } catch (e2) {
        return { ok: false, reason: "network", url: url, error: String((e2 && e2.message) || e2) };
      }
    }
  }

  function reasonText(reason) {
    if (reason === "mixed-content") return "HTTPS bloqueia pedidos para IPs locais. Abre a app por HTTP na rede local.";
    if (reason === "network") return "Sem resposta. Confirma o IP e a rede.";
    if (reason === "no-fetch") return "Este browser não suporta fetch.";
    return "Falhou: " + (reason || "erro");
  }

  var api = {
    KEY: KEY,
    DEMO_KEY: DEMO_KEY,
    ROOM_ORDER: ROOM_ORDER,
    DEFAULTS: DEFAULTS,
    HOME_DEFAULTS: HOME_DEFAULTS,
    uid: uid,
    cloneDefaults: cloneDefaults,
    cloneHome: cloneHome,
    validIP: validIP,
    nextIP: nextIP,
    normalize: normalize,
    load: load,
    save: save,
    grouped: grouped,
    commandURL: commandURL,
    mixedContent: mixedContent,
    defaultDemo: defaultDemo,
    getDemo: getDemo,
    setDemo: setDemo,
    send: send,
    probe: probe,
    reasonText: reasonText
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Estores = api;
})(typeof window !== "undefined" ? window : globalThis);
