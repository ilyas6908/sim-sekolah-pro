/**
 * 26. SmartEdu_Claude-Antigravity — Storage & In-Memory Cache Layer
 * Menggunakan IndexedDB untuk ketahanan data besar di iOS/Android/Desktop
 * serta In-Memory Cache agar perpindahan antar menu terasa instan (0ms).
 */
(function (global) {
  'use strict';

  var DB_NAME = 'SmartEdu26DB';
  var DB_VER = 1;
  var dbPromise = null;

  var MEM = {
    routes: {},
    ts: {}
  };

  function lsRead(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function lsWrite(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) { return false; }
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!global.indexedDB) { resolve(null); return; }
      var settled = false, timer = null;
      function done(db) {
        if (settled) {
          if (db) { try { db.close(); } catch (e) {} }
          return;
        }
        settled = true;
        if (timer) clearTimeout(timer);
        resolve(db);
      }
      timer = setTimeout(function () { done(null); }, 2500);
      try {
        var req = global.indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'k' });
          if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'id', autoIncrement: true });
        };
        req.onsuccess = function (ev) { done(ev.target.result); };
        req.onerror = function () { done(null); };
        req.onblocked = function () { done(null); };
      } catch (e) { done(null); }
    });
    return dbPromise;
  }

  function idbGet(key) {
    return openDB().then(function (db) {
      if (!db) return lsRead('idb_' + key, null);
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readonly');
          var req = tx.objectStore('kv').get(key);
          req.onsuccess = function () { resolve(req.result ? req.result.v : null); };
          req.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }

  function idbSet(key, val) {
    return openDB().then(function (db) {
      if (!db) return lsWrite('idb_' + key, val);
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put({ k: key, v: val, t: Date.now() });
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function idbDel(key) {
    return openDB().then(function (db) {
      if (!db) {
        try { global.localStorage.removeItem('idb_' + key); } catch (e) {}
        return true;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').delete(key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function queuePush(item) {
    return openDB().then(function (db) {
      if (!db) {
        var q = lsRead('idb__queue', []);
        q.push({ id: Date.now() + Math.random(), item: item, ts: Date.now() });
        return lsWrite('idb__queue', q);
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('queue', 'readwrite');
          tx.objectStore('queue').add({ item: item, ts: Date.now() });
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function queueAll() {
    return openDB().then(function (db) {
      if (!db) return lsRead('idb__queue', []);
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('queue', 'readonly');
          var req = tx.objectStore('queue').getAll();
          req.onsuccess = function () { resolve(req.result || []); };
          req.onerror = function () { resolve([]); };
        } catch (e) { resolve([]); }
      });
    });
  }

  function queueDelete(id) {
    return openDB().then(function (db) {
      if (!db) {
        var q = lsRead('idb__queue', []).filter(function (x) { return x.id !== id; });
        return lsWrite('idb__queue', q);
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('queue', 'readwrite');
          tx.objectStore('queue').delete(id);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  /* In-Memory Route Cache (Nol loading berulang saat pindah menu) */
  function memGet(key, maxAgeMs) {
    if (!(key in MEM.routes)) return undefined;
    if (maxAgeMs && (Date.now() - (MEM.ts[key] || 0) > maxAgeMs)) return undefined;
    return MEM.routes[key];
  }

  function memSet(key, val) {
    MEM.routes[key] = val;
    MEM.ts[key] = Date.now();
    return val;
  }

  function memInvalidate(prefix) {
    if (!prefix) { MEM.routes = {}; MEM.ts = {}; return; }
    Object.keys(MEM.routes).forEach(function (k) {
      if (k.indexOf(prefix) === 0) {
        delete MEM.routes[k];
        delete MEM.ts[k];
      }
    });
  }

  function savePeriodVaultBackup(vaultObj) {
    return idbSet('simpro_period_vault_v1', vaultObj || {});
  }

  function loadPeriodVaultBackup() {
    return idbGet('simpro_period_vault_v1');
  }

  function saveDocAsset(kode, asset) {
    if (!kode || !asset) return Promise.resolve(false);
    return idbSet('simpro_doc_asset_v1:' + String(kode).trim(), asset);
  }

  function getDocAsset(kode) {
    if (!kode) return Promise.resolve(null);
    return idbGet('simpro_doc_asset_v1:' + String(kode).trim());
  }

  function delDocAsset(kode) {
    if (!kode) return Promise.resolve(false);
    return idbDel('simpro_doc_asset_v1:' + String(kode).trim());
  }

  global.SEStorage = {
    get: idbGet,
    set: idbSet,
    del: idbDel,
    queuePush: queuePush,
    queueAll: queueAll,
    queueDelete: queueDelete,
    memGet: memGet,
    memSet: memSet,
    memInvalidate: memInvalidate,
    savePeriodVaultBackup: savePeriodVaultBackup,
    loadPeriodVaultBackup: loadPeriodVaultBackup,
    saveDocAsset: saveDocAsset,
    getDocAsset: getDocAsset,
    delDocAsset: delDocAsset
  };
})(window);
