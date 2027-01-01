/* SOUNDQUEST — local life-journal storage (browser only). */
(function () {
  "use strict";

  var KEY = "soundquest.life.v1";

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "m-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function readRaw() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeRaw(arr) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(arr));
      return true;
    } catch (e) {
      return false;
    }
  }

  function normalize(x) {
    x = x || {};
    return {
      id: x.id || uid(),
      date: x.date || new Date().toISOString().slice(0, 10),
      title: String(x.title || "Untitled moment").slice(0, 80),
      mood: x.mood || "Life",
      text: String(x.text || "").slice(0, 600),
      source: "you",
      createdAt: x.createdAt || new Date().toISOString()
    };
  }

  var LifeStore = {
    KEY: KEY,

    all: function () {
      return readRaw();
    },

    add: function (data) {
      var arr = readRaw();
      var entry = normalize(data);
      arr.unshift(entry);
      writeRaw(arr);
      return entry;
    },

    remove: function (id) {
      writeRaw(readRaw().filter(function (e) { return e.id !== id; }));
    },

    reset: function () {
      try { window.localStorage.removeItem(KEY); } catch (e) {}
    },

    exportJSON: function () {
      var payload = {
        app: "SOUNDQUEST",
        kind: "life-backup",
        exportedAt: new Date().toISOString(),
        life: readRaw()
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "soundquest-life-backup.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    },

    importFile: function (file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var data = JSON.parse(String(reader.result));
            var arr = Array.isArray(data) ? data
              : (data && Array.isArray(data.life) ? data.life : null);
            if (!arr) throw new Error("Invalid backup format");

            var merged = readRaw();
            var ids = {};
            merged.forEach(function (e) { ids[e.id] = true; });
            var added = 0;

            arr.forEach(function (x) {
              if (!x || (!x.title && !x.text)) return;
              var n = normalize(x);
              if (ids[n.id]) n.id = uid();
              ids[n.id] = true;
              merged.push(n);
              added++;
            });

            merged.sort(function (a, b) {
              return String(b.date || "").localeCompare(String(a.date || ""));
            });
            writeRaw(merged);
            resolve(added);
          } catch (e) {
            reject(e);
          }
        };
        reader.onerror = function () { reject(reader.error || new Error("read failed")); };
        reader.readAsText(file);
      });
    }
  };

  window.LifeStore = LifeStore;
})();
