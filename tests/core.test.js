"use strict";

const assert = require("assert");
const E = require("../js/estores-core.js");

function eq(actual, expected, label) {
  assert.deepStrictEqual(actual, expected, label);
}

// IP validation
eq(E.validIP("192.168.1.100"), true, "valid IP");
eq(E.validIP("192.168.1.255"), true, "valid .255");
eq(E.validIP("192.168.1.256"), false, "octet > 255");
eq(E.validIP("192.168.1"), false, "too short");
eq(E.validIP(""), false, "empty");
eq(E.validIP("abc"), false, "not an IP");

// Next free IP starts at .100 and skips used
eq(E.nextIP([]), "192.168.1.100", "empty -> .100");
eq(E.nextIP([{ ip: "192.168.1.100" }, { ip: "192.168.1.101" }]), "192.168.1.102", "skips used");
const defaults = E.cloneDefaults();
eq(E.nextIP(defaults), "192.168.1.109", "defaults end at .108");

// Command URLs
eq(E.commandURL({ ip: "192.168.1.100", channel: 0 }, "open"),
  "http://192.168.1.100/rpc/Cover.Open?id=0", "open URL");
eq(E.commandURL({ ip: "192.168.1.101", channel: 1 }, "close"),
  "http://192.168.1.101/rpc/Cover.Close?id=1", "close URL");
eq(E.commandURL({ ip: "192.168.1.102", channel: 0 }, "stop"),
  "http://192.168.1.102/rpc/Cover.Stop?id=0", "stop URL");
eq(E.commandURL({ ip: "192.168.1.103", channel: 2 }, "position", 30),
  "http://192.168.1.103/rpc/Cover.GoToPosition?id=2&pos=30", "position URL");
eq(E.commandURL({ ip: "192.168.1.103", channel: 0 }, "position", -10),
  "http://192.168.1.103/rpc/Cover.GoToPosition?id=0&pos=0", "position clamps low");
eq(E.commandURL({ ip: "192.168.1.103", channel: 0 }, "position", 140),
  "http://192.168.1.103/rpc/Cover.GoToPosition?id=0&pos=100", "position clamps high");

// Grouping: preset rooms first, custom rooms after, insertion preserved
const devices = [
  { id: "1", room: "Garagem", name: "G", ip: "192.168.1.120", channel: 0, pos: 0 },
  { id: "2", room: "Sala", name: "S1", ip: "192.168.1.100", channel: 0, pos: 10 },
  { id: "3", room: "Quarto", name: "Q1", ip: "192.168.1.101", channel: 0, pos: 20 },
  { id: "4", room: "Sala", name: "S2", ip: "192.168.1.102", channel: 0, pos: 30 }
];
const groups = E.grouped(devices);
eq(groups.map(g => g.name), ["Sala", "Quarto", "Garagem"], "room order");
eq(groups[0].devices.map(d => d.name), ["S1", "S2"], "room membership");

// Normalization clamps and fills defaults
const n = E.normalize({ name: "X", room: "Sala", ip: "999.1.1.1", channel: 99, pos: 500 });
eq(n.ip, "192.168.1.100", "invalid IP falls back");
eq(n.channel, 15, "channel clamps");
eq(n.pos, 100, "pos clamps");
eq(typeof n.id, "string", "id generated");

// Home preset: 4 stores, same IP, distinct channels
const home = E.cloneHome();
eq(home.length, 4, "home has 4 stores");
eq(new Set(home.map(d => d.ip)).size, 1, "home shares one IP");
eq(home.map(d => d.channel), [0, 1, 2, 3], "home channels are 0-3");
eq(home.map(d => d.room), ["Sala", "Quarto Júlia", "Quarto Pais", "Cozinha"], "home rooms");

console.log("core.test.js: " + 24 + " assertions passed");
