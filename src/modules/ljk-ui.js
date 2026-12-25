/**
 * 26. SmartEdu_Claude-Antigravity — Modul Antarmuka Koreksi LJK OMR
 * Seluruh fitur 25. Koreksi LJK terintegrasi penuh dengan SmartEdu & Offline-First IndexedDB.
 * Powered by Ilyas Auliya Alqarany Spensago @2026
 */
(function (global) {
  'use strict';

  var E = global.LjkEngine;
  var UI = global.SEUi;
  var API = global.SEApi;
  var ST = global.SEStorage;

  var S = E.defaultState();
  var B = E.buildBubbles(S);
  var loadedScope = '';
  var loadingScope = '';
  var loadingPromise = null;
  var smartRoster = [];
  var smartClasses = [];
  var smartSubjects = [];
  var syncTimer = null;

  /* ---- Runtime OMR Scanner State ---- */
  var D = null, orig = null, cur = null, queue = [], pts = [], im = null, sc0 = 1;
  var aut = null, tmode = false, tmpl = { b: [], p: [] };
  var turIdx = 0;
  var lastSavedInfo = null;
  var kunciSaveTimer = null;
  var activeKunciCtx = null;
  var kcDirty = false;
  var renderedPgPreview = '';
  var cloudSyncStatus = '';

  function getLjkPeriod() {
    if (global.SmartEduModule && global.SmartEduModule.getViewPeriod) {
      var vp = global.SmartEduModule.getViewPeriod();
      if (vp && vp.academic_year) return vp;
    }
    if (global.SEApi && global.SEApi.getPeriod) {
      var ap = global.SEApi.getPeriod();
      if (ap && ap.academic_year) return ap;
    }
    return null;
  }

  function periodSlugFrom(ay, sem) {
    return String(ay || '').replace(/[^a-z0-9]/gi, '') + '_' + String(sem || 'Ganjil').replace(/[^a-z0-9]/gi, '');
  }

  function isLjkArchive() {
    return !!(global.SmartEduModule && global.SmartEduModule.isArchiveView && global.SmartEduModule.isArchiveView());
  }

  function scopeKey() {
    var ctx = global.SEApp && global.SEApp.user ? global.SEApp.user : null;
    if (!ctx) return 'ljk26_offline';
    var base = 'ljk26_' + (ctx.id || ctx.name || 'guru');
    var p = getLjkPeriod();
    return (p && p.academic_year) ? (base + '_' + periodSlugFrom(p.academic_year, p.semester)) : base;
  }

  function resetScopeRuntime() {
    clearTimeout(kunciSaveTimer); kunciSaveTimer = null;
    clearTimeout(syncTimer); syncTimer = null;
    D = null; orig = null; cur = null; queue = []; pts = []; im = null;
    aut = null; tmode = false; lastSavedInfo = null; activeKunciCtx = null;
    kcDirty = false; renderedPgPreview = ''; cloudSyncStatus = '';
  }

  function loadLocal() {
    var sk = scopeKey();
    if (loadedScope === sk) return Promise.resolve(S);
    if (loadingScope === sk && loadingPromise) return loadingPromise;
    resetScopeRuntime();
    loadingScope = sk;
    var ctx = global.SEApp && global.SEApp.user ? global.SEApp.user : null;
    var baseKey = ctx ? ('ljk26_' + (ctx.id || ctx.name || 'guru')) : 'ljk26_offline';
    var boot = global.SmartEduModule && global.SmartEduModule.state && global.SmartEduModule.state.boot;
    var pCur = getLjkPeriod();
    var isBasePer = !!(boot && !boot.is_archive && pCur && (!boot.periods || boot.periods.length <= 1 ||
      (boot.periods[0].academic_year === pCur.academic_year && boot.periods[0].semester === pCur.semester)));

    loadingPromise = ST.get(sk).then(function (data) {
      if (!data && ctx && sk !== baseKey && isBasePer) {
        var migKey = baseKey + '__permig';
        return Promise.all([ST.get(migKey), ST.get(baseKey)]).then(function (arr) {
          if (!arr[0] && arr[1] && typeof arr[1] === 'object') {
            return ST.set(sk, arr[1]).then(function () { return ST.set(migKey, sk); }).then(function () { return arr[1]; });
          }
          return null;
        });
      }
      return data;
    }).then(function (data) {
      if (!data && sk === 'ljk26_offline') {
        try {
          var legacy = global.localStorage.getItem('ljk1');
          if (legacy) data = JSON.parse(legacy);
        } catch (e) {}
      }
      var def = E.defaultState();
      if (data && typeof data === 'object') {
        S = def;
        Object.keys(def).forEach(function (k) {
          if (data[k] !== undefined && k !== 'cfg') S[k] = data[k];
        });
        S.cfg = Object.assign(def.cfg, data.cfg || {});
      } else {
        S = def;
      }
      S.tpl = S.tpl || [];
      S.sis = S.sis || [];
      S.kat = S.kat || {};
      S.katLog = S.katLog || [];
      S.lock = S.lock || {};
      S.audit = S.audit || [];
      S.bank = S.bank || [];
      S.keyTs = S.keyTs || {};
      S.keyUndo = S.keyUndo || {};
      S.delHasil = S.delHasil || {};
      S.at = S.at || 'std';
      if (/^SMP Negeri 1 Gondang$/i.test(S.cfg.sekolah)) S.cfg.sekolah = 'SMPN 1 GONDANG';
      B = E.buildBubbles(S);
      loadedScope = sk;
      loadingScope = '';
      loadingPromise = null;
      return S;
    }, function (err) {
      loadingScope = '';
      loadingPromise = null;
      throw err;
    });
    return loadingPromise;
  }

  function applyBootDefaults(boot) {
    if (!boot) return;
    var vp = boot.period || boot.school || {};
    if (boot.school) {
      if (!S.cfg.sekolah || S.cfg.sekolah === 'SMPN 1 GONDANG') {
        S.cfg.sekolah = boot.school.school_name || S.cfg.sekolah;
      }
      if (boot.school.headmaster_name) S.cfg.kepsek = boot.school.headmaster_name;
      if (boot.school.headmaster_nip) S.cfg.nipK = boot.school.headmaster_nip;
    }
    if (vp.academic_year) S.cfg.tp = vp.academic_year;
    if (vp.semester) S.cfg.sem = vp.semester;
    if (boot.name && (!S.cfg.guru || S.cfg.guru === 'ILYAS, S.Pd.' || S.cfg.guru === 'Mode Offline LJK')) S.cfg.guru = boot.name;
    if (boot.nip && (!S.cfg.nipG || S.cfg.nipG === '196908052007011026')) S.cfg.nipG = boot.nip;
    if (boot.classes) smartClasses = boot.classes;
    if (boot.subjects) smartSubjects = boot.subjects;
    refreshDatalist();
  }

  function nextTs() {
    S.ts = Math.max(Date.now(), (S.ts || 0) + 1);
    return S.ts;
  }

  function snapshotSlotKey(slot) {
    return (S.keys && S.keys[slot]) ? JSON.parse(JSON.stringify(S.keys[slot])) : null;
  }

  function markKeyChanged(slot, beforeSnap, reason) {
    var ts = nextTs();
    S.keyTs = S.keyTs || {};
    S.keyTs[slot] = ts;
    if (beforeSnap && E.hasKeyContent(beforeSnap)) {
      var afterSnap = S.keys && S.keys[slot];
      if (JSON.stringify(beforeSnap) !== JSON.stringify(afterSnap)) {
        S.keyUndo = S.keyUndo || {};
        S.keyUndo[slot] = { at: ts, desc: reason || 'Kunci sebelumnya', key: beforeSnap };
      }
    }
  }

  function saveState(skipCloud) {
    clearTimeout(kunciSaveTimer);
    kunciSaveTimer = null;
    if (isLjkArchive()) {
      UI.toast('Mode Arsip (Hanya Baca): Data periode lalu tidak dapat diubah.', 'err');
      return Promise.resolve(false);
    }
    nextTs();
    var p = ST.set(scopeKey(), S).then(function (ok) {
      if (ok === false) UI.toast('Penyimpanan lokal gagal atau penuh. Ekspor Cadangan JSON.', 'err');
      return ok !== false;
    });
    if (!skipCloud) scheduleCloudSync();
    return p;
  }

  function scheduleCloudSync() {
    if (isLjkArchive()) return;
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      if (navigator.onLine) syncToCloud(true);
      else ST.queuePush({ type: 'ljkSync', ts: Date.now() });
    }, 2500);
  }

  function syncToCloud(silent) {
    if (isLjkArchive()) {
      if (!silent) UI.toast('Mode Arsip (Hanya Baca): Tidak dapat menyinkronkan perubahan ke periode lalu.', 'err');
      return Promise.resolve(false);
    }
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) {
      if (!silent) UI.toast('Mode Offline aktif: data tersimpan aman di perangkat. Masuk ke server sekolah untuk sinkron ke Google Sheets.', 'err');
      return Promise.resolve(false);
    }
    var list = getAllScored();
    var rows = list.map(function (h) {
      var n = h.n;
      return [h.nama, h.kelas, h.mapel, h.pk || 'A', h.tgl || '', n.p, n.q, n.s, n.u, h.fin, ketN(h.fin)];
    });
    var items = list.map(function (h) {
      return {
        id: h.id, studentId: h.studentId || '', nis: h.nis || '', nama: h.nama,
        kelas: h.kelas, mapel: h.mapel, pk: h.pk || 'A', tgl: h.tgl || '',
        skorAwal: h.n.tot, skorAkhir: h.fin,
        katrol: E.katCfg(S, h.mapel, h.kelas) || {},
        rem: h.rem || {}, a: h.a, foto: h.foto || ''
      };
    });
    var payload = {
      json: JSON.stringify(S),
      rows: rows,
      items: items,
      meta: {
        sekolah: S.cfg.sekolah, guru: S.cfg.guru, nipG: S.cfg.nipG,
        kepsek: S.cfg.kepsek, nipK: S.cfg.nipK, tp: S.cfg.tp, sem: S.cfg.sem
      }
    };
    if (!silent) setMsg('Menyinkronkan ke Google Sheets...');
    var syncScope = scopeKey();
    return API.call(token, 'ljkSync', payload).then(function (res) {
      if (scopeKey() !== syncScope) return false;
      if (res && res.mergedJson) {
        try {
          var srvMerged = JSON.parse(res.mergedJson);
          S = E.mergeStates(S, srvMerged, true);
          S.ts = nextTs();
          B = E.buildBubbles(S);
          ST.set(syncScope, S);
          if (global.SEApp && activeKunciCtx && activeKunciCtx.isConnected && global.SEApp.view === 'ljk-kunci') {
            renderKunciView(activeKunciCtx);
          }
        } catch (e) {}
      }
      setMsg('Tersinkron ke Google Sheets pada ' + new Date().toLocaleTimeString('id-ID'));
      if (!silent) UI.toast('Data LJK berhasil disinkronkan ke Google Sheets.', 'ok');
      if (typeof global.SEApp.refreshSyncBadge === 'function') global.SEApp.refreshSyncBadge();
      return true;
    }).catch(function (err) {
      ST.queuePush({ type: 'ljkSync', ts: Date.now() });
      if (!silent) UI.toast('Gagal sinkron: ' + err.message, 'err');
      setMsg('Menunggu koneksi untuk sinkronisasi otomatis.');
      return false;
    });
  }

  function pullFromCloud(manual) {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) {
      if (manual) UI.toast('Server Google Apps Script belum terhubung.', 'err');
      return Promise.resolve(false);
    }
    var pullScope = scopeKey();
    var startPullTs = S.ts || 0;
    if (manual) UI.busy(true, 'Memuat data LJK & daftar siswa...');
    return API.call(token, 'ljkPull', {}).then(function (res) {
      if (scopeKey() !== pullScope) {
        if (manual) UI.busy(false);
        return false;
      }
      if (Array.isArray(res.roster)) {
        smartRoster = res.roster;
        if (res.roster.length && (!S.sis.length || manual)) {
          S.sis = res.roster.map(function (r) { return { no: r.nis || '', nama: r.nama, kelas: r.kelas || '', id: r.id }; });
          S.sisTs = nextTs();
        } else if (!res.roster.length && manual) {
          UI.toast('Roster kelas tanggung jawab Anda masih kosong. Isi Jadwal Pelajaran atau hubungi Admin untuk menetapkan Kelas Ampuan.', 'info');
        }
      }
      if (res.classes) smartClasses = res.classes;
      if (res.subjects) smartSubjects = res.subjects;
      var localEditedDuringPull = !manual && ((S.ts || 0) > startPullTs);
      if (res.stateJson) {
        try {
          var remote = JSON.parse(res.stateJson);
          var merged = E.mergeStates(S, remote, !!manual && !localEditedDuringPull);
          merged.ts = Math.max(Number(merged.ts || 0), (S.ts || 0) + 1);
          S = merged;
          B = E.buildBubbles(S);
          ST.set(pullScope, S);
          if (manual) {
            UI.toast('Data LJK & roster berhasil diselaraskan dengan Google Sheets.', 'ok');
          } else if (global.SEApp && activeKunciCtx && activeKunciCtx.isConnected && global.SEApp.view === 'ljk-kunci' && !localEditedDuringPull) {
            renderKunciView(activeKunciCtx);
          }
          if (localEditedDuringPull || ((S.ts || 0) > (remote.ts || 0))) {
            syncToCloud(true);
          }
        } catch (e) {
          if (localEditedDuringPull) syncToCloud(true);
        }
      } else if (!manual && (S.hasil.length || Object.keys(S.keys || {}).length)) {
        syncToCloud(true);
      }
      if (manual) UI.busy(false);
      return true;
    }).catch(function (err) {
      if (manual) { UI.busy(false); UI.toast(err.message, 'err'); }
      return false;
    });
  }

  function flushOfflineQueue() {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer() || !navigator.onLine) return Promise.resolve();
    return ST.queueAll().then(function (items) {
      if (!items.length) return;
      return syncToCloud(true).then(function (ok) {
        if (!ok) return;
        return Promise.all(items.map(function (it) { return ST.queueDelete(it.id); }));
      });
    });
  }

  /* ---- Helpers ---- */
  function esc(s) { return UI.esc(s); }
  function fm1(v) { return Number.isInteger(v) ? String(v) : Number(v).toFixed(1); }
  function f2(x, d) { return Number(x).toFixed(d === undefined ? 2 : d); }
  function PENG() { return +S.pen || 90; }
  function ketN(n) { return n >= PENG() ? 'Pengayaan' : (n >= Number(S.cfg.kkm || 75) ? 'Tuntas' : 'Remedial'); }
  function barHtml(p, c) {
    var pct = Math.max(0, Math.min(100, p));
    return '<div class="bar"><i style="width:' + pct + '%;' + (c ? 'background:' + c : '') + '"></i></div>';
  }
  function setMsg(t) {
    var el = document.getElementById('ljk-msg');
    if (el) el.textContent = t;
  }
  function kopLines() {
    return ['PEMERINTAH KABUPATEN MOJOKERTO', 'DINAS PENDIDIKAN', String(S.cfg.sekolah || 'SMPN 1 GONDANG').toUpperCase()];
  }
  function fmtT(i) {
    if (!i || i.indexOf('-') < 0) return i || '-';
    var p = i.split('-');
    return p[2] + '-' + p[1] + '-' + p[0];
  }
  function tgIso(c) {
    if (!c || /-/.test(c)) return '';
    var d = +c.slice(0, 2), m = +c.slice(2, 4);
    return (d < 1 || d > 31 || m < 1 || m > 12) ? '' : ('20' + c.slice(4, 6) + '-' + c.slice(2, 4) + '-' + c.slice(0, 2));
  }
  function tgR(L) {
    var seen = {}, out = [];
    L.forEach(function (x) { if (x.tgl && !seen[x.tgl]) { seen[x.tgl] = 1; out.push(x.tgl); } });
    out.sort();
    return out.length ? out.map(fmtT).join(', ') : (S.cfg.tgl || '-');
  }
  function getAllScored() {
    return E.katrolApply(S, S.hasil.map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk, h.kelas)) });
    }));
  }
  function getAllClasses() {
    var seen = {}, list = [];
    function add(nm) {
      var s = String(nm || '').trim();
      if (!s) return;
      var k = E.normClassKey(s);
      if (seen[k]) return;
      seen[k] = 1;
      list.push(s);
    }
    (smartClasses || []).forEach(function (x) { add(x && x.name ? x.name : x); });
    (S.sis || []).forEach(function (x) { add(x && x.kelas); });
    (S.hasil || []).forEach(function (x) { add(x && x.kelas); });
    add(S.cfg && S.cfg.kelas);
    return list.sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); });
  }

  function getFilteredScored() {
    return E.katrolApply(S, S.hasil.filter(function (h) {
      var okMapel = S.fm === 'all' || h.mapel === S.fm;
      var okJen = !S.fmJen || S.fmJen === 'all' || E.gradeFromClass(h.kelas) === S.fmJen;
      var okCls = !S.fmCls || S.fmCls === 'all' || E.normClassKey(h.kelas) === E.normClassKey(S.fmCls);
      return okMapel && okJen && okCls;
    }).map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk, h.kelas)) });
    }));
  }

  function jenLabel(j) {
    return j === '7' ? 'Kelas 7' : (j === '8' ? 'Kelas 8' : (j === '9' ? 'Kelas 9' : 'Umum'));
  }
  function jenOptions(selected, blankLabel) {
    return '<option value="">' + esc(blankLabel || 'Umum (Semua Kelas)') + '</option>' +
      ['7', '8', '9'].map(function (j) {
        return '<option value="' + j + '"' + (String(selected || '') === j ? ' selected' : '') + '>Kelas ' + j + ' (' + (j === '7' ? 'VII' : j === '8' ? 'VIII' : 'IX') + ')</option>';
      }).join('');
  }

  function getAllMapel() {
    var seen = {}, list = [];
    function add(m) {
      var s = String(m || '').trim();
      if (!s) return;
      var k = s.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      list.push(s);
    }
    E.MP.forEach(add);
    (smartSubjects || []).forEach(function (x) { add(x && x.name ? x.name : x); });
    add(S.cfg && S.cfg.mapel);
    add(S.tplMapelCustom);
    (S.hasil || []).forEach(function (h) { add(h && h.mapel); });
    Object.keys(S.keys || {}).forEach(function (k) { add(String(k).split('|')[0]); });
    return list;
  }

  function mapelOptions(selected) {
    return getAllMapel().map(function (m) {
      return '<option value="' + esc(m) + '"' + (m === selected ? ' selected' : '') + '>' + esc(m) + '</option>';
    }).join('');
  }

  var MT = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    csv: 'text/csv',
    json: 'application/json'
  };

  function ensureLjkLibs(keys, check, label, fn) {
    if (check()) return fn();
    if (typeof global.SELoadLibs !== 'function') return UI.toast('Pustaka ' + label + ' belum termuat.', 'err');
    UI.busy(true, 'Menyiapkan pustaka ' + label + '...');
    return global.SELoadLibs(keys).then(function () {
      UI.busy(false);
      if (!check()) return UI.toast('Pustaka ' + label + ' gagal dimuat.', 'err');
      return fn();
    }, function (e) { UI.busy(false); UI.toast(e.message, 'err'); });
  }

  function safeLjkFileName(name) {
    return String(name || 'dokumen').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() || 'dokumen';
  }
  function isJsPdfReady() {
    return !!(global.jspdf && global.jspdf.jsPDF && global.jspdf.jsPDF.API && global.jspdf.jsPDF.API.autoTable);
  }
  function downloadBlob(name, data) {
    name = safeLjkFileName(name);
    var ex = String(name).split('.').pop();
    var b = new Blob([data], { type: MT[ex] || 'application/octet-stream' });
    if (UI.isIOS() && navigator.canShare && global.File) {
      var file = new File([b], name, { type: b.type });
      if (navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: name }).then(function () {
          UI.toast('Berkas dibagikan: ' + name, 'ok');
        }).catch(function (e) {
          if (e && e.name === 'AbortError') return;
          fallbackDownload(b, name);
        });
      }
    }
    fallbackDownload(b, name);
    return Promise.resolve();
  }

  function fallbackDownload(b, name) {
    try {
      var u = URL.createObjectURL(b);
      var a = document.createElement('a');
      a.href = u; a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      UI.toast('Berkas diunduh: ' + name, 'ok');
    } catch (e) {
      UI.toast('Gagal mengunduh berkas.', 'err');
    }
  }

  /* ---- Audit & Lock Kunci ---- */
  function addAudit(aksi, ket) {
    S.audit = S.audit || [];
    var last = S.audit[S.audit.length - 1];
    if (last && last.aksi === aksi && last.ket === ket && (Date.now() - last.t < 30000)) return;
    S.audit.push({ t: Date.now(), oleh: S.cfg.guru || '-', aksi: aksi, ket: ket });
    if (S.audit.length > 300) S.audit.shift();
  }
  function lkKey() { return E.keySlot(S.cfg.mapel, S.pk, S.jen || ''); }
  function isKeyLocked() { return !!(S.lock && S.lock[lkKey()]); }
  function auditKeyChange(desc) {
    var j = S.jen || '';
    var n = S.hasil.filter(function (h) {
      return h.mapel === S.cfg.mapel && (h.pk || 'A') === (S.pk || 'A') && (!j || E.gradeFromClass(h.kelas) === j);
    }).length;
    if (n) addAudit('Ubah kunci', S.cfg.mapel + ' (' + jenLabel(j) + ') paket ' + (S.pk || 'A') + ': ' + desc + ' (' + n + ' hasil terhitung ulang)');
  }
  var LOCK_MSG = 'Kunci terkunci. Buka kunci di bagian atas dengan alasan untuk mengubahnya.';

  /* ==================================================================
     TAB 1: PINDAI LJK & ENTRI MANUAL (`ljk-scan`)
     ================================================================== */
  function actBubble(b, k) {
    if (b.t === 'pg') return b.n < k.nPG;
    if (b.t === 'kk') return b.n < k.nKK;
    if (b.t === 'bs') return b.n < k.nBS;
    return true;
  }

  function bubbleState(b, a, k) {
    if (b.t === 'pg') return [a.pg[b.n] === 'ABCD'[b.i], k.pg[b.n] === 'ABCD'[b.i], !!k.pg[b.n]];
    if (b.t === 'kk') return [a.kk[b.n].indexOf(b.i) >= 0, k.kk[b.n].indexOf(b.i) >= 0, k.kk[b.n].length > 0];
    if (b.t === 'bs') return [a.bs[b.n][b.r] === 'BS'[b.i], k.bs[b.n][b.r] === 'BS'[b.i], !!k.bs[b.n][b.r]];
    if (b.t === 'no') return [a.no[b.n] == b.i, false, false];
    if (b.t === 'tg') return [(a.tg || '------')[b.n] == b.i, false, false];
    return [a.mp === b.i, false, false];
  }

  function curMapel() {
    if (!cur) return S.cfg.mapel || E.MP[0];
    return cur.mapel || E.MP[cur.cm >= 0 ? cur.cm : 0] || S.cfg.mapel || E.MP[0];
  }

  function curKeyMeta() {
    var klEl = document.getElementById('ljk-kl');
    var kl = klEl ? klEl.value : (S.cfg.kelas || '');
    var mp = curMapel();
    var pk = cur ? (cur.pk || 'A') : 'A';
    var detJen = E.gradeFromClass(kl);
    var spec = detJen ? E.keySlot(mp, pk, detJen) : '';
    var hasSpec = !!(spec && S.keys && E.hasKeyContent(S.keys[spec]));
    var um = E.keySlot(mp, pk, '');
    var hasUm = !!(S.keys && E.hasKeyContent(S.keys[um]));
    return {
      mp: mp, pk: pk, kl: kl, detJen: detJen,
      k: E.KP(S, mp, pk, kl),
      mode: hasSpec ? 'spec' : (hasUm ? 'umum' : 'empty')
    };
  }

  function curKey() {
    return curKeyMeta().k;
  }

  function updateKeyIndicator() {
    var el = document.getElementById('ljk-key-ind');
    if (!el || !cur) return;
    var inf = curKeyMeta();
    if (inf.mode === 'spec') {
      el.style.color = 'var(--ok)';
      el.textContent = 'Kunci aktif: ' + inf.mp + ' · Kelas ' + inf.detJen + ' · Paket ' + inf.pk + ' (' + inf.k.nPG + ' PG)';
    } else if (inf.mode === 'umum') {
      el.style.color = 'var(--p)';
      el.textContent = 'Kunci aktif: ' + inf.mp + ' · Cadangan Umum · Paket ' + inf.pk + (inf.detJen ? ' (kunci Kelas ' + inf.detJen + ' belum diisi)' : '');
    } else {
      el.style.color = 'var(--warn)';
      el.textContent = 'Kunci ' + inf.mp + (inf.detJen ? ' Kelas ' + inf.detJen : '') + ' Paket ' + inf.pk + ' masih kosong (skor sementara 0).';
    }
  }

  function renderScanView(c) {
    var archRO = isLjkArchive(), disA = archRO ? ' disabled' : '';
    c.innerHTML =
      UI.pageHead('Pindai & Koreksi LJK', 'Pindai foto LJK dengan kamera/galeri secara offline di perangkat atau entri jawaban manual.',
        archRO ? '' : '<button class="btn" type="button" id="ljk-btn-sync">' + UI.ico('cloud-arrow-up', 15) + ' Sinkron Cloud</button>') +
      '<div class="card">' +
      (archRO ? '<div class="hint" style="color:#b45309;font-weight:600;margin-bottom:8px">Mode Arsip (Hanya Baca): Pemindaian LJK baru dinonaktifkan saat membuka periode lalu.</div>' : '') +
      '<h3>' + UI.ico('camera', 16) + ' Sumber Lembar Jawaban</h3>' +
      '<div class="row-wrap" style="margin-top:8px">' +
      '<button class="btn btn-p" type="button" id="ljk-cam-btn"' + disA + '>' + UI.ico('camera', 16) + ' Ambil Foto</button>' +
      '<button class="btn btn-sky" type="button" id="ljk-gal-btn"' + disA + '>' + UI.ico('upload', 16) + ' Pilih dari Galeri</button>' +
      '<button class="btn" type="button" id="ljk-man-btn"' + disA + '>' + UI.ico('pen-to-square', 16) + ' Entri Manual</button>' +
      '</div>' +
      '<input id="ljk-fc" type="file" accept="image/*" capture="environment" hidden>' +
      '<input id="ljk-fg" type="file" accept="image/*" multiple hidden>' +
      '<p class="hint" style="margin-top:8px">Bisa memilih banyak foto sekaligus. Pengolahan citra berjalan 100% di perangkat Anda tanpa mengunggah foto mentah ke server.</p>' +
      '</div>' +
      '<div class="card" id="ljk-step" hidden>' +
      '<h3 id="ljk-stx">Menandai sudut kertas</h3>' +
      '<div class="ljk-sc"><canvas id="ljk-cv"></canvas></div>' +
      '<div class="row-wrap" style="margin-top:10px">' +
      '<button class="btn btn-g" id="ljk-ba" type="button" hidden>' + UI.ico('check', 15) + ' Pakai Sudut Otomatis</button>' +
      '<button class="btn" id="ljk-full" type="button">Foto Sudah Rata (Penuh)</button>' +
      '<button class="btn" id="ljk-skip1" type="button">Lewati</button>' +
      '</div></div>' +
      '<div class="card" id="ljk-tp" hidden>' +
      '<h3>Template Baru dari Foto</h3><p class="hint" id="ljk-tph"></p>' +
      '<div class="ljk-sc z"><canvas id="ljk-tc" width="1132" height="1600"></canvas></div>' +
      '<div class="grid3" style="margin-top:10px">' +
      '<div><label>Jumlah soal pada blok</label><input id="ljk-tqn" type="number" min="1" max="60" value="10"></div>' +
      '<div><label>Jumlah pilihan (A sampai D)</label><input id="ljk-tqm" type="number" min="2" max="4" value="4"></div>' +
      '<div><label>Nomor soal pertama blok</label><input id="ljk-tqs" type="number" min="1" value="1"></div>' +
      '</div>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn btn-p" type="button" id="ljk-tadd">Tambah Blok</button><button class="btn" type="button" id="ljk-tundo">Urungkan</button></div>' +
      '<label>Nama template</label><input id="ljk-tqname" placeholder="mis. LJK PTS 40 PG">' +
      '<div class="row-wrap" style="margin-top:10px"><button class="btn btn-g" type="button" id="ljk-tsave">Simpan Template</button><button class="btn" type="button" id="ljk-tcancel">Batal</button></div>' +
      '</div>' +
      '<div class="card" id="ljk-res" hidden>' +
      '<div class="row-wrap" style="justify-content:space-between;align-items:center">' +
      '<div><div class="ljk-big" id="ljk-tot">0</div><div class="hint" id="ljk-det"></div></div>' +
      '<button class="btn" id="ljk-bz" type="button">Perbesar / Normal</button>' +
      '</div>' +
      '<p class="hint" id="ljk-hz">Ketuk bulatan pada gambar untuk mengoreksi hasil baca. Hijau benar, merah salah, garis putus-putus kunci yang tidak dihitamkan.</p>' +
      '<div id="ljk-rv" role="status"></div>' +
      '<div id="ljk-ent" hidden></div>' +
      '<div class="row-wrap" id="ljk-rb" style="margin:8px 0">' +
      '<span class="hint" style="margin:0">Baca ulang:</span>' +
      '<button class="btn sm" type="button" data-sens="0">Lebih Peka</button>' +
      '<button class="btn sm" type="button" data-sens="1">Normal</button>' +
      '<button class="btn sm" type="button" data-sens="2">Kurang Peka</button>' +
      '</div>' +
      '<div class="ljk-sc w"><canvas id="ljk-wc" width="1132" height="1600"></canvas></div>' +
      '<div class="grid3" style="margin-top:12px">' +
      '<div><label>Nama peserta</label><input id="ljk-nm" list="ljk-dsis" autocomplete="off"><datalist id="ljk-dsis"></datalist></div>' +
      '<div><label>Kelas</label><input id="ljk-kl" list="ljk-dkls" placeholder="mis. 7A, 8B, 9G, IX-A"><datalist id="ljk-dkls"></datalist></div>' +
      '<div><label>Nomor peserta (terbaca)</label><input id="ljk-np" readonly></div>' +
      '<div><label>Mata pelajaran (kunci)</label><select id="ljk-cm"></select></div>' +
      '<div><label>Paket soal</label><select id="ljk-pk"><option>A</option><option>B</option></select></div>' +
      '<div><label>Tanggal ujian</label><input id="ljk-tgl" type="date"></div>' +
      '<div><label>Nilai uraian (maks <span id="ljk-mu">20</span>)</label><input id="ljk-ur" type="number" min="0" step="0.5" value="0"></div>' +
      '</div>' +
      '<div id="ljk-key-ind" class="hint" style="margin-top:6px;font-weight:600"></div>' +
      '<div id="ljk-isi"></div>' +
      '<div class="row-wrap" style="margin-top:14px">' +
      '<button class="btn btn-p" type="button" id="ljk-simpan">' + UI.ico('floppy-disk', 15) + ' Simpan Nilai</button>' +
      '<button class="btn btn-d" type="button" id="ljk-buang">Buang</button>' +
      '</div>' +
      '<div id="ljk-last-saved" hidden style="margin-top:10px"></div></div>' +
      '<p id="ljk-msg" class="hint" role="status"></p>';

    bindScanEvents(c);
    refreshDatalist();
  }

  function refreshDatalist() {
    var dl = document.getElementById('ljk-dsis');
    if (dl) {
      dl.innerHTML = (S.sis || []).map(function (q) { return '<option value="' + esc(q.nama) + '">'; }).join('');
    }
    var dkl = document.getElementById('ljk-dkls');
    if (dkl) {
      var cl = getAllClasses();
      if (!cl.length) {
        ['7', '8', '9'].forEach(function (g) { ['A', 'B', 'C', 'D', 'E', 'F'].forEach(function (r) { cl.push(g + r); }); });
      }
      dkl.innerHTML = cl.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
    }
  }

  function bindScanEvents(c) {
    var sbtn = c.querySelector('#ljk-btn-sync');
    if (sbtn) sbtn.onclick = function () { syncToCloud(false); };
    c.querySelector('#ljk-cam-btn').onclick = function () { c.querySelector('#ljk-fc').click(); };
    c.querySelector('#ljk-gal-btn').onclick = function () { c.querySelector('#ljk-fg').click(); };
    c.querySelector('#ljk-man-btn').onclick = function () { openManual(); };
    c.querySelector('#ljk-fc').onchange = function (e) { pickFiles(e.target.files); e.target.value = ''; };
    c.querySelector('#ljk-fg').onchange = function (e) { pickFiles(e.target.files); e.target.value = ''; };

    c.querySelector('#ljk-ba').onclick = function () { pts = aut; runWarp(); };
    c.querySelector('#ljk-full').onclick = function () { pts = [[0, 0], [im.width, 0], [im.width, im.height], [0, im.height]]; runWarp(); };
    c.querySelector('#ljk-skip1').onclick = skipItem;
    c.querySelector('#ljk-buang').onclick = skipItem;
    c.querySelector('#ljk-bz').onclick = function () { c.querySelector('.ljk-sc.w').classList.toggle('z'); };

    c.querySelector('#ljk-cv').onclick = function (e) {
      var cv = e.currentTarget;
      if (pts.length >= 4) return;
      if (!pts.length && aut) {
        aut = null;
        c.querySelector('#ljk-ba').hidden = true;
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      }
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * cv.width / r.width;
      var y = (e.clientY - r.top) * cv.height / r.height;
      var ctx = cv.getContext('2d');
      pts.push([x / sc0, y / sc0]);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      updateStepPrompt();
      if (pts.length === 4) setTimeout(runWarp, 40);
    };

    c.querySelector('#ljk-wc').onclick = function (e) {
      if (!cur || cur.man) return;
      var wc = e.currentTarget, r = wc.getBoundingClientRect();
      var x = (e.clientX - r.left) * E.W / r.width;
      var y = (e.clientY - r.top) * E.H / r.height;
      var k = curKey(), b = null, d = 15;
      B.forEach(function (q) {
        if (!actBubble(q, k)) return;
        var m = Math.hypot(q.x - x, q.y - y);
        if (m < d) { d = m; b = q; }
      });
      if (!b) return;
      var a = cur.a;
      if (b.t === 'pg') a.pg[b.n] = a.pg[b.n] === 'ABCD'[b.i] ? '' : 'ABCD'[b.i];
      else if (b.t === 'kk') {
        var idx = a.kk[b.n].indexOf(b.i);
        if (idx < 0) a.kk[b.n].push(b.i); else a.kk[b.n].splice(idx, 1);
      } else if (b.t === 'bs') {
        var v = 'BS'[b.i];
        a.bs[b.n][b.r] = a.bs[b.n][b.r] === v ? '' : v;
      } else if (b.t === 'no') {
        var s = a.no.split('');
        s[b.n] = s[b.n] == b.i ? '-' : b.i;
        a.no = s.join('');
      } else if (b.t === 'tg') {
        var t = (a.tg || '------').split('');
        t[b.n] = t[b.n] == b.i ? '-' : b.i;
        a.tg = t.join('');
      } else {
        a.mp = a.mp === b.i ? -1 : b.i;
      }
      drawResult();
    };

    c.querySelector('#ljk-rb').onclick = function (e) {
      var btn = e.target.closest('button[data-sens]');
      if (!btn || !D || !cur || cur.man) return;
      var m = +btn.dataset.sens;
      var mult = [0.7, 1, 1.35][m];
      var a = E.derive(D, B, S.thr * mult);
      a.ur = cur.a.ur; a.is = cur.a.is;
      cur.a = a; cur.tgs = null;
      drawResult();
      UI.toast(['Dibaca ulang: lebih peka', 'Dibaca ulang: normal', 'Dibaca ulang: kurang peka'][m]);
    };

    c.querySelector('#ljk-cm').onchange = function (e) {
      var val = e.target.value;
      if (/^\d+$/.test(val) && E.MP[+val]) val = E.MP[+val];
      cur.mapel = val;
      cur.cm = E.MP.indexOf(val);
      drawResult();
    };
    c.querySelector('#ljk-ur').oninput = drawResult;
    c.querySelector('#ljk-pk').onchange = function (e) { cur.pk = e.target.value; drawResult(); };
    var onKelasChange = function () {
      if (!cur) return;
      if (cur.man) { renderManualEntry(); drawManualScore(); }
      else drawResult();
    };
    c.querySelector('#ljk-kl').oninput = onKelasChange;
    c.querySelector('#ljk-kl').onchange = onKelasChange;
    c.querySelector('#ljk-nm').onchange = function () {
      var val = document.getElementById('ljk-nm').value;
      var q = (S.sis || []).find(function (x) { return x.nama === val; });
      if (q && q.kelas) {
        document.getElementById('ljk-kl').value = q.kelas;
        if (cur) {
          if (cur.man) { renderManualEntry(); drawManualScore(); }
          else drawResult();
        }
      }
    };
    c.onclick = function (e) {
      var goRes = e.target.closest('#ljk-go-hasil');
      if (goRes) global.SEApp.go('ljk-hasil');
    };

    c.querySelector('#ljk-isi').onclick = function (e) {
      var b = e.target.closest('button[data-isi]');
      if (!b || !cur) return;
      var i = +b.dataset.isi, x = +b.dataset.v;
      cur.a.is[i] = cur.a.is[i] === x ? -1 : x;
      drawResult();
    };

    c.querySelector('#ljk-ent').onclick = function (e) {
      var b = e.target.closest('button[data-m]');
      if (!b || !cur) return;
      var a = cur.a, n = +b.dataset.n, v = b.dataset.v, m = b.dataset.m;
      if (m === 'pg') a.pg[n] = a.pg[n] === v ? '' : v;
      else if (m === 'kk') {
        var l = a.kk[n], p = l.indexOf(+v);
        if (p < 0) l.push(+v); else l.splice(p, 1);
      } else {
        var curV = a.bs[n][+v];
        a.bs[n][+v] = curV === '' ? 'B' : (curV === 'B' ? 'S' : '');
      }
      renderManualEntry();
      drawManualScore();
    };

    c.querySelector('#ljk-simpan').onclick = saveCurrentResult;

    /* Template Builder Events */
    c.querySelector('#ljk-tc').onclick = function (e) {
      if (tmpl.p.length >= 2) return;
      var tc = e.currentTarget, r = tc.getBoundingClientRect();
      tmpl.p.push([(e.clientX - r.left) * E.W / r.width, (e.clientY - r.top) * E.H / r.height]);
      drawTemplateEditor();
    };
    ['ljk-tqn', 'ljk-tqm', 'ljk-tqs'].forEach(function (id) {
      c.querySelector('#' + id).oninput = drawTemplateEditor;
    });
    c.querySelector('#ljk-tadd').onclick = function () {
      if (tmpl.p.length < 2) return UI.toast('Tandai dulu dua titik: bulatan pertama dan terakhir.', 'err');
      var b = getTemplateBlock();
      tmpl.b.push(b);
      document.getElementById('ljk-tqs').value = b.s + b.n;
      tmpl.p = [];
      drawTemplateEditor();
      UI.toast('Blok ' + tmpl.b.length + ' ditambahkan.', 'ok');
    };
    c.querySelector('#ljk-tundo').onclick = function () {
      if (tmpl.p.length) tmpl.p.pop(); else tmpl.b.pop();
      drawTemplateEditor();
    };
    c.querySelector('#ljk-tcancel').onclick = function () {
      tmode = false; queue = [];
      document.getElementById('ljk-tp').hidden = true;
    };
    c.querySelector('#ljk-tsave').onclick = function () {
      if (!tmpl.b.length) return UI.toast('Tambahkan minimal satu blok soal.', 'err');
      var id = '' + Date.now();
      var nama = (document.getElementById('ljk-tqname').value || '').trim() || ('Template ' + (S.tpl.length + 1));
      var tot = tmpl.b.reduce(function (a, b) { return Math.max(a, b.s - 1 + b.n); }, 0);
      S.tpl.push({ id: id, nama: nama, blocks: tmpl.b });
      S.at = id;
      var k = E.ensureKey(S, S.cfg.mapel);
      k.nPG = tot; k.nKK = 0; k.nBS = 0;
      saveState();
      B = E.buildBubbles(S);
      tmode = false; queue = [];
      document.getElementById('ljk-tp').hidden = true;
      UI.toast('Template "' + nama + '" (' + tot + ' soal) tersimpan.', 'ok');
      global.SEApp.go('ljk-atur');
    };
  }

  function pickFiles(fs) {
    queue = Array.prototype.slice.call(fs || []);
    nextFile();
  }

  function nextFile() {
    var res = document.getElementById('ljk-res'), step = document.getElementById('ljk-step');
    if (res) res.hidden = true;
    if (!queue.length) { if (step) step.hidden = true; return; }
    var f = queue.shift(), u = URL.createObjectURL(f);
    im = new Image();
    im.onload = function () {
      var cv = document.getElementById('ljk-cv');
      sc0 = Math.min(1, 1000 / im.width);
      cv.width = im.width * sc0;
      cv.height = im.height * sc0;
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      pts = [];
      step.hidden = false;
      updateStepPrompt();
      showAutoCorners();
    };
    im.src = u;
  }

  function updateStepPrompt() {
    var el = document.getElementById('ljk-stx');
    if (!el) return;
    var labels = ['Ketuk sudut kiri-atas kertas', 'Ketuk sudut kanan-atas', 'Ketuk sudut kanan-bawah', 'Ketuk sudut kiri-bawah'];
    el.textContent = pts.length < 4 ? (labels[pts.length] + ' (' + (queue.length + 1) + ' foto tersisa)') : 'Memproses gambar...';
  }

  function showAutoCorners() {
    aut = null;
    var ba = document.getElementById('ljk-ba'), cv = document.getElementById('ljk-cv');
    if (ba) ba.hidden = true;
    try {
      var a = E.autoCornerDetect(im);
      if (E.okQuad(a, im)) {
        aut = a;
        if (ba) ba.hidden = false;
        var c = cv.getContext('2d');
        c.fillStyle = '#059669';
        a.forEach(function (q) { c.beginPath(); c.arc(q[0] * sc0, q[1] * sc0, 10, 0, 7); c.fill(); });
        document.getElementById('ljk-stx').textContent = 'Sudut terdeteksi (titik hijau). Ketuk Pakai Sudut Otomatis, atau ketuk 4 sudut manual.';
      }
    } catch (e) {}
  }

  function runWarp() {
    orig = E.warpImage(im, pts);
    D = orig.data;
    var a = E.derive(D, B, S.thr);
    var mpO = (a.mp >= 0 && (S.keys[E.MP[a.mp]] || S.keys[E.MP[a.mp] + '|K7'] || S.keys[E.MP[a.mp] + '|K8'] || S.keys[E.MP[a.mp] + '|K9'])) ? E.MP[a.mp] : (S.cfg.mapel || E.MP[0]);
    cur = {
      a: a,
      pk: S.lp || 'A',
      mapel: mpO,
      cm: E.MP.indexOf(mpO)
    };
    document.getElementById('ljk-cm').innerHTML = mapelOptions(mpO);
    document.getElementById('ljk-kl').value = S.cfg.kelas || '';
    document.getElementById('ljk-nm').value = '';
    document.getElementById('ljk-ur').value = 0;
    document.getElementById('ljk-pk').value = cur.pk;
    matchStudentFromNo();
    document.getElementById('ljk-tgl').value = tgIso(cur.a.tg);
    cur.tgs = cur.a.tg;
    document.getElementById('ljk-step').hidden = true;
    if (tmode) return startTemplateBuilder();
    setScanMode(false);
    document.getElementById('ljk-res').hidden = false;
    drawResult();
    document.getElementById('ljk-res').scrollIntoView({ behavior: 'smooth' });
  }

  function matchStudentFromNo() {
    var d = cur.a.no.replace(/-/g, '');
    if (!d) return;
    var q = (S.sis || []).find(function (x) {
      return x.no && (x.no === d || x.no.slice(-d.length) === d);
    });
    if (q) {
      document.getElementById('ljk-nm').value = q.nama;
      document.getElementById('ljk-kl').value = q.kelas || S.cfg.kelas || '';
      cur.matchedStudent = q;
    }
  }

  function skipItem() {
    if (queue.length) nextFile();
    else {
      var step = document.getElementById('ljk-step'), res = document.getElementById('ljk-res');
      if (step) step.hidden = true;
      if (res) res.hidden = true;
    }
  }

  function setScanMode(isManual) {
    document.querySelector('.ljk-sc.w').hidden = isManual;
    document.getElementById('ljk-bz').hidden = isManual;
    document.getElementById('ljk-hz').hidden = isManual;
    document.getElementById('ljk-ent').hidden = !isManual;
    document.getElementById('ljk-rb').hidden = isManual;
    document.getElementById('ljk-np').closest('div').hidden = isManual;
  }

  function drawRing(ctx, b, color, dashed) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, (b.t === 'pg' || b.t === 'no' || b.t === 'mp') ? 12 : 13, 0, 7);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = color;
    ctx.setLineDash(dashed ? [4, 3] : []);
    ctx.stroke();
  }

  function drawResult() {
    if (cur.man) { renderManualEntry(); return drawManualScore(); }
    var wc = document.getElementById('ljk-wc');
    var ctx = wc.getContext('2d'), k = curKey();
    ctx.putImageData(orig, 0, 0);
    B.forEach(function (b) {
      if (!actBubble(b, k)) return;
      var st = bubbleState(b, cur.a, k), s = st[0], kx = st[1], kd = st[2];
      if (s) drawRing(ctx, b, kd ? (kx ? '#19a05a' : '#e03a3a') : '#0b8fd6');
      else if (kd && kx) drawRing(ctx, b, '#19a05a', 1);
    });
    (cur.a.fa || []).forEach(function (b) {
      if (actBubble(b, k) && !bubbleState(b, cur.a, k)[0]) drawRing(ctx, b, '#e8a317', 1);
    });
    cur.a.ur = Math.min(+document.getElementById('ljk-ur').value || 0, k.mu);
    var t = E.nilai(cur.a, k);
    document.getElementById('ljk-tot').textContent = t.tot;
    document.getElementById('ljk-mu').textContent = k.mu;
    document.getElementById('ljk-det').textContent = 'PG ' + t.p + '/' + k.nPG + ' · Kompleks ' + t.q + '/' + k.nKK + ' · Benar-Salah ' + t.s + '/' + t.nb + ' · Isian/Uraian ' + t.u + '/' + t.um;
    document.getElementById('ljk-np').value = cur.a.no.replace(/-/g, '·');
    var io = tgIso(cur.a.tg);
    if (io && cur.tgs !== cur.a.tg) { document.getElementById('ljk-tgl').value = io; cur.tgs = cur.a.tg; }
    updateKeyIndicator();
    renderReviewBox();
    renderIsianBox();
  }

  function renderReviewBox() {
    var a = cur.a, k = curKey(), L = [], g = [], ko = [], bg = [], kk = [];
    var i, r;
    for (i = 0; i < k.nPG; i++) {
      if (a.pg[i] === '*') g.push(i + 1);
      else if (k.pg[i] && !a.pg[i]) ko.push(i + 1);
    }
    for (i = 0; i < k.nBS; i++) for (r = 0; r < 5; r++) if (a.bs[i][r] === '*') bg.push((i + 1) + '.' + (r + 1));
    for (i = 0; i < k.nKK; i++) if (k.kk[i].length && !a.kk[i].length) kk.push(i + 1);
    var ni = E.nI(k), ib = [];
    for (i = 0; i < ni; i++) if (!(a.is[i] >= 0)) ib.push(i + 1);
    if (ib.length) L.push('Isian belum dinilai: no. ' + ib.join(', '));
    if (g.length) L.push('PG ganda (dihitung salah): no. ' + g.join(', '));
    if (ko.length) L.push('PG kosong: no. ' + ko.join(', '));
    if (bg.length) L.push('Benar-salah ganda: ' + bg.join(', '));
    if (kk.length) L.push('PG kompleks kosong: no. ' + kk.join(', '));
    if (S.at === 'std' && !cur.man) {
      if (/-/.test(a.no)) L.push('Nomor peserta belum terbaca lengkap');
      if (!tgIso(a.tg)) L.push('Tanggal ujian belum terbaca');
    }
    var fa = (a.fa || []).filter(function (b) { return actBubble(b, k) && !bubbleState(b, a, k)[0]; }).length;
    if (fa) L.push(fa + ' goresan samar (lingkaran jingga putus-putus), ketuk bulatan bila perlu');
    var rv = document.getElementById('ljk-rv');
    if (!rv) return;
    rv.innerHTML = L.length
      ? '<div class="card" style="border-color:var(--warn);background:rgba(217,119,6,0.06)"><b>Perlu ditinjau (' + L.length + ')</b><ul style="margin:6px 0 0;padding-left:18px">' + L.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>'
      : '<div class="card" style="border-color:var(--ok);background:rgba(5,150,105,0.06)"><b>' + UI.ico('circle-check', 15) + ' Pembacaan bersih — siap disimpan.</b></div>';
  }

  function renderIsianBox() {
    var k = curKey(), n = E.nI(k), a = cur.a, el = document.getElementById('ljk-isi');
    document.getElementById('ljk-ur').closest('div').hidden = n > 0;
    if (!n) { el.innerHTML = ''; return; }
    var rows = [];
    for (var i = 0; i < n; i++) {
      var v = a.is[i];
      var btns = [[2, 'Benar'], [1, 'Sebagian'], [0, 'Salah']].map(function (pr) {
        return '<button class="ljk-o' + (v === pr[0] ? ' on' : '') + '" type="button" style="width:auto;border-radius:8px;padding:0 10px" data-isi="' + i + '" data-v="' + pr[0] + '">' + pr[1] + '</button>';
      }).join('');
      rows.push('<div class="ljk-q"><b>' + (i + 1) + '</b><span style="flex:1;min-width:100px;font-size:13px">' + esc(k.isk[i] || '(kunci belum diisi)') + '</span>' + btns + '</div>');
    }
    el.innerHTML = '<h4 style="margin:14px 0 6px">IV. Isian (ketuk untuk menilai)</h4>' + rows.join('');
  }

  function renderLastSavedBanner() {
    var el = document.getElementById('ljk-last-saved');
    if (!el) return;
    if (!lastSavedInfo) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<div class="card" style="margin:0;border-color:var(--ok);background:rgba(5,150,105,0.08);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '<span><b>Tersimpan:</b> ' + esc(lastSavedInfo.nama) + (lastSavedInfo.kelas ? ' (' + esc(lastSavedInfo.kelas) + ')' : '') + ' · ' + esc(lastSavedInfo.mapel) + ' — Nilai <b>' + fm1(lastSavedInfo.tot) + '</b> <span class="hint">(Total hasil: ' + lastSavedInfo.count + ')</span></span>' +
      '<button class="btn sm" type="button" id="ljk-go-hasil">Lihat Hasil</button></div>';
  }

  function openManual(pv) {
    var mp = pv ? (pv.mapel || E.MP[pv.cm >= 0 ? pv.cm : 0]) : (S.cfg.mapel || E.MP[0]);
    var bsInit = [];
    for (var i = 0; i < 5; i++) bsInit.push(['', '', '', '', '']);
    cur = {
      a: { pg: new Array(60).fill(''), kk: [[], [], [], [], []], bs: bsInit, no: '-----', mp: -1, ur: 0, is: new Array(20).fill(-1), tg: '------' },
      pk: pv ? pv.pk : (S.lp || 'A'),
      mapel: mp,
      cm: E.MP.indexOf(mp),
      qsDraft: '',
      man: true
    };
    orig = null; queue = [];
    document.getElementById('ljk-step').hidden = true;
    document.getElementById('ljk-tp').hidden = true;
    document.getElementById('ljk-cm').innerHTML = mapelOptions(mp);
    document.getElementById('ljk-pk').value = cur.pk;
    if (!pv) {
      document.getElementById('ljk-kl').value = S.cfg.kelas || '';
      lastSavedInfo = null;
    }
    document.getElementById('ljk-nm').value = '';
    document.getElementById('ljk-ur').value = 0;
    document.getElementById('ljk-tgl').value = S.lt || '';
    setScanMode(true);
    document.getElementById('ljk-res').hidden = false;
    renderManualEntry();
    drawManualScore();
    renderLastSavedBanner();
    document.getElementById('ljk-res').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('ljk-nm').focus();
  }

  function labelBS(k, i, v) {
    if (!v) return '·';
    return (k.bl && k.bl[i] === 'RT') ? (v === 'B' ? 'R' : 'TR') : v;
  }

  function applyQuickAnswers() {
    var qsEl = document.getElementById('ljk-qs');
    var raw = qsEl ? qsEl.value : (cur && cur.qsDraft) || '';
    var t = String(raw || '').toUpperCase().replace(/[^A-D\-]/g, '');
    if (!t || !cur) return false;
    var k2 = curKey();
    for (var idx = 0; idx < Math.min(t.length, k2.nPG); idx++) {
      cur.a.pg[idx] = t[idx] === '-' ? '' : t[idx];
    }
    cur.qsDraft = '';
    return true;
  }

  function renderManualEntry() {
    var prevEl = document.getElementById('ljk-qs');
    if (cur && prevEl) cur.qsDraft = prevEl.value;
    var k = curKey(), a = cur.a;
    var h = '<label for="ljk-qs">Ketik cepat jawaban PG (contoh ABCDDA; tanda - berarti kosong)</label>' +
      '<div class="row-wrap"><input id="ljk-qs" autocomplete="off" autocapitalize="characters" style="flex:1" placeholder="ABCDABCD..." value="' + esc((cur && cur.qsDraft) || '') + '"><button class="btn" type="button" id="ljk-qisi">Terapkan</button></div>' +
      '<h4 style="margin:12px 0 4px">I. Pilihan Ganda</h4><div class="ljk-k">';
    var i, r;
    for (i = 0; i < k.nPG; i++) {
      h += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + ['A', 'B', 'C', 'D'].map(function (l) {
        return '<button class="ljk-o' + (a.pg[i] === l ? ' on' : '') + '" type="button" data-m="pg" data-n="' + i + '" data-v="' + l + '">' + l + '</button>';
      }).join('') + '</div>';
    }
    h += '</div>';
    if (k.nKK) {
      h += '<h4 style="margin:12px 0 4px">II. PG Kompleks</h4>';
      for (i = 0; i < k.nKK; i++) {
        h += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + [0, 1, 2, 3].map(function (j) {
          return '<button class="ljk-o' + (a.kk[i].indexOf(j) >= 0 ? ' on' : '') + '" type="button" data-m="kk" data-n="' + i + '" data-v="' + j + '">' + (j + 1) + '</button>';
        }).join('') + '</div>';
      }
    }
    if (k.nBS) {
      h += '<h4 style="margin:12px 0 4px">III. Benar-Salah / Relevan-Tidak Relevan</h4><p class="hint">Ketuk untuk bergantian: kosong, B, S.</p>';
      for (i = 0; i < k.nBS; i++) {
        h += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + [0, 1, 2, 3, 4].map(function (rr) {
          return '<button class="ljk-o' + (a.bs[i][rr] ? ' on' : '') + '" type="button" data-m="bs" data-n="' + i + '" data-v="' + rr + '">' + labelBS(k, i, a.bs[i][rr]) + '</button>';
        }).join('') + '</div>';
      }
    }
    var box = document.getElementById('ljk-ent');
    box.innerHTML = h;
    var qsIn = document.getElementById('ljk-qs');
    var qbtn = document.getElementById('ljk-qisi');
    if (qsIn) {
      qsIn.oninput = function () { if (cur) cur.qsDraft = qsIn.value; };
      qsIn.onkeydown = function (ev) { if (ev.key === 'Enter' && qbtn) { ev.preventDefault(); qbtn.click(); } };
    }
    if (qbtn) {
      qbtn.onclick = function () {
        applyQuickAnswers();
        renderManualEntry();
        drawManualScore();
      };
    }
  }

  function drawManualScore() {
    var k = curKey();
    cur.a.ur = Math.min(+document.getElementById('ljk-ur').value || 0, k.mu);
    var t = E.nilai(cur.a, k);
    document.getElementById('ljk-tot').textContent = t.tot;
    document.getElementById('ljk-mu').textContent = k.mu;
    document.getElementById('ljk-det').textContent = 'PG ' + t.p + '/' + k.nPG + ' · Kompleks ' + t.q + '/' + k.nKK + ' · Benar-Salah ' + t.s + '/' + t.nb + ' · Isian/Uraian ' + t.u + '/' + t.um;
    updateKeyIndicator();
    renderReviewBox();
    renderIsianBox();
  }

  function saveCurrentResult() {
    if (cur && cur.man) applyQuickAnswers();
    cur.a.ur = +document.getElementById('ljk-ur').value || 0;
    if (cur.edit) return saveEditedResult();
    S.lp = cur.pk;
    S.lt = document.getElementById('ljk-tgl').value;
    var mpName = curMapel();
    var namaVal = (document.getElementById('ljk-nm').value || '').trim() || 'Tanpa nama';
    var kelasVal = (document.getElementById('ljk-kl').value || '').trim();
    var detJen = E.gradeFromClass(kelasVal);
    var kSpec = detJen ? E.keySlot(mpName, cur.pk, detJen) : '';
    var lk = (kSpec && S.keys && E.hasKeyContent(S.keys[kSpec])) ? kSpec : E.keySlot(mpName, cur.pk, '');
    S.lock = S.lock || {};
    if (S.lock[lk] === undefined) {
      S.lock[lk] = true;
      S.keyTs = S.keyTs || {};
      S.keyTs[lk] = nextTs();
      addAudit('Kunci dikunci', 'Otomatis setelah hasil pertama disimpan: ' + mpName + ' (' + (kSpec === lk ? 'Kelas ' + detJen : 'Umum') + ') paket ' + cur.pk);
    }
    var normK = kelasVal ? E.normClassKey(kelasVal) : '';
    var matchedStu = cur.matchedStudent || (S.sis || []).find(function (x) {
      return x.nama === namaVal && (!normK || !x.kelas || E.normClassKey(x.kelas) === normK);
    }) || (S.sis || []).find(function (x) { return x.nama === namaVal; }) || {};
    var lastResId = S.hasil.reduce(function (m, x) { return Math.max(m, Number(x.id) || 0); }, 0);
    var resTs = nextTs();
    var item = {
      id: Math.max(Date.now(), lastResId + 1),
      studentId: matchedStu.id || '',
      nis: matchedStu.no || cur.a.no.replace(/-/g, ''),
      nama: namaVal,
      kelas: kelasVal,
      mapel: mpName,
      pk: cur.pk,
      tgl: document.getElementById('ljk-tgl').value,
      a: JSON.parse(JSON.stringify(cur.a)),
      updatedAt: resTs
    };
    var isDup = S.hasil.some(function (h) {
      return E.normMapelKey(h.mapel) === E.normMapelKey(mpName) &&
        (h.pk || 'A') === (cur.pk || 'A') &&
        (!normK || !h.kelas || E.normClassKey(h.kelas) === normK) &&
        ((item.nis && h.nis && String(h.nis) === String(item.nis)) || String(h.nama || '').trim().toLowerCase() === namaVal.toLowerCase());
    });
    var sc = E.nilai(item.a, E.KP(S, mpName, item.pk, kelasVal));
    S.hasil.push(item);
    saveState();
    lastSavedInfo = { nama: item.nama, kelas: item.kelas, mapel: item.mapel, tot: sc.tot, count: S.hasil.length };
    UI.toast('Nilai ' + item.nama + ' (' + sc.tot + ') tersimpan.' + (isDup ? ' (Catatan: ada entri ganda pada kelas/mapel ini)' : ''), isDup ? '' : 'ok');

    var token = global.SEApp ? global.SEApp.token : null;
    if (!cur.man && S.foto !== false && token && API.hasServer() && navigator.onLine) {
      var wc = document.getElementById('ljk-wc');
      API.call(token, 'ljkSavePhoto', {
        nama: item.nama, mapel: item.mapel, dataUrl: wc.toDataURL('image/jpeg', 0.72)
      }).then(function (res) {
        if (res && res.fileId) { item.foto = res.fileId; saveState(); }
      }).catch(function () {});
    }

    if (cur.man) {
      var pc = cur;
      setMsg('Tersimpan: ' + item.nama + '. Siap entri siswa berikutnya.');
      return openManual(pc);
    }
    if (queue.length) nextFile();
    else {
      document.getElementById('ljk-res').hidden = true;
      document.getElementById('ljk-step').hidden = true;
      global.SEApp.go('ljk-hasil');
    }
  }

  function saveEditedResult() {
    var h = S.hasil.find(function (x) { return x.id == cur.edit; });
    if (!h) return UI.toast('Hasil tidak ditemukan.', 'err');
    var mp = curMapel();
    var sb = E.nilai(h.a, E.KP(S, h.mapel, h.pk, h.kelas)).tot;
    var ds = diffAnswers(h.a, cur.a);
    var lama = { nama: h.nama, kelas: h.kelas, mapel: h.mapel, pk: h.pk || 'A', tgl: h.tgl };
    Object.assign(h, {
      nama: document.getElementById('ljk-nm').value || 'Tanpa nama',
      kelas: document.getElementById('ljk-kl').value,
      mapel: mp, pk: cur.pk,
      tgl: document.getElementById('ljk-tgl').value,
      a: JSON.parse(JSON.stringify(cur.a)),
      updatedAt: nextTs()
    });
    var sa = E.nilai(h.a, E.KP(S, h.mapel, h.pk, h.kelas)).tot;
    var meta = ['nama', 'kelas', 'mapel', 'pk', 'tgl'].filter(function (k) {
      return (lama[k] || '') !== (h[k] || '');
    }).map(function (k) { return k + ' ' + (lama[k] || '-') + ' menjadi ' + (h[k] || '-'); });
    addAudit('Ubah hasil', h.nama + ' (' + mp + '): nilai awal ' + fm1(sb) + ' menjadi ' + fm1(sa) + (ds ? '; ' + ds : '') + (meta.length ? '; ' + meta.join(', ') : ''));
    saveState();
    UI.toast('Hasil diperbarui dan dicatat di Riwayat perubahan.', 'ok');
    global.SEApp.go('ljk-hasil');
  }

  function diffAnswers(a, b) {
    var o = [], pg = [];
    var i, j;
    for (i = 0; i < 60; i++) if ((a.pg[i] || '') !== (b.pg[i] || '')) pg.push(i + 1);
    if (pg.length) o.push('PG no. ' + pg.slice(0, 12).join(',') + (pg.length > 12 ? '...' : ''));
    var kk = 0, bs = 0, is = 0;
    for (i = 0; i < 5; i++) {
      if (JSON.stringify((a.kk[i] || []).slice().sort()) !== JSON.stringify((b.kk[i] || []).slice().sort())) kk++;
      for (j = 0; j < 5; j++) if ((a.bs[i][j] || '') !== (b.bs[i][j] || '')) bs++;
    }
    for (i = 0; i < 20; i++) if ((a.is || [])[i] !== (b.is || [])[i]) is++;
    if (kk) o.push(kk + ' PG kompleks');
    if (bs) o.push(bs + ' pernyataan B-S/R-TR');
    if (is) o.push(is + ' isian');
    if ((a.ur || 0) !== (b.ur || 0)) o.push('uraian ' + (a.ur || 0) + ' menjadi ' + (b.ur || 0));
    return o.length ? 'jawaban diubah: ' + o.join(', ') : '';
  }

  /* ---- Template Builder ---- */
  function startTemplateBuilder() {
    tmpl = { b: [], p: [] };
    document.getElementById('ljk-tp').hidden = false;
    document.getElementById('ljk-tph').textContent = 'Ketuk bulatan pilihan pertama pada soal pertama blok (titik merah), lalu bulatan pilihan terakhir pada soal terakhir blok. Isi jumlah soal & pilihan, lalu ketuk Tambah Blok.';
    drawTemplateEditor();
    document.getElementById('ljk-tp').scrollIntoView({ behavior: 'smooth' });
  }
  function getTemplateBlock() {
    var q = tmpl.p;
    return {
      s: +document.getElementById('ljk-tqs').value || 1,
      n: Math.max(1, Math.min(60, +document.getElementById('ljk-tqn').value || 1)),
      m: Math.max(2, Math.min(4, +document.getElementById('ljk-tqm').value || 4)),
      x0: q[0][0], y0: q[0][1], x1: q[1][0], y1: q[1][1]
    };
  }
  function drawTemplateEditor() {
    var tc = document.getElementById('ljk-tc'), x = tc.getContext('2d');
    function drawB(b, col) {
      x.strokeStyle = col;
      E.tgen(b).forEach(function (q) { x.beginPath(); x.arc(q.x, q.y, 11, 0, 7); x.stroke(); });
    }
    x.putImageData(orig, 0, 0);
    x.lineWidth = 3;
    tmpl.b.forEach(function (b) { drawB(b, '#19a05a'); });
    if (tmpl.p.length === 2) drawB(getTemplateBlock(), '#0b8fd6');
    x.fillStyle = '#dc2626';
    tmpl.p.forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], 7, 0, 7); x.fill(); });
  }

  /* ==================================================================
     TAB 2: KUNCI JAWABAN, TP & BANK SOAL (`ljk-kunci`)
     ================================================================== */
  function buildKunciStatusPills(mapel, pk) {
    return ['', '7', '8', '9'].map(function (jg) {
      var sl = E.keySlot(mapel, pk, jg);
      var sk = S.keys && S.keys[sl];
      var ok = E.hasKeyContent(sk);
      return '<span class="badge ' + (ok ? 'b-green' : 'b-gray') + '">' + esc(jenLabel(jg)) + (ok ? ' · Terisi' : ' · Kosong') + '</span>';
    }).join(' ');
  }

  function buildKunciSectionsHtml(k, dis) {
    var pgHtml = '', kkHtml = '', bsHtml = '', isHtml = '', i;
    for (i = 0; i < k.nPG; i++) {
      pgHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + ['A', 'B', 'C', 'D'].map(function (l) {
        return '<button class="ljk-o' + (k.pg[i] === l ? ' on' : '') + '" type="button" data-t="pg" data-n="' + i + '" data-v="' + l + '"' + dis + '>' + l + '</button>';
      }).join('') + '</div>';
    }
    for (i = 0; i < k.nKK; i++) {
      kkHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + [0, 1, 2, 3].map(function (j) {
        return '<button class="ljk-o' + (k.kk[i].indexOf(j) >= 0 ? ' on' : '') + '" type="button" data-t="kk" data-n="' + i + '" data-v="' + j + '"' + dis + '>' + (j + 1) + '</button>';
      }).join('') + '</div>';
    }
    for (i = 0; i < k.nBS; i++) {
      bsHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b><button class="btn sm" type="button" data-t="bl" data-n="' + i + '"' + dis + '>' + (k.bl[i] === 'RT' ? 'R/TR' : 'B/S') + '</button>' + [0, 1, 2, 3, 4].map(function (rr) {
        return '<button class="ljk-o' + (k.bs[i][rr] ? ' on' : '') + '" type="button" data-t="bs" data-n="' + i + '" data-v="' + rr + '"' + dis + '>' + labelBS(k, i, k.bs[i][rr]) + '</button>';
      }).join('') + '</div>';
    }
    for (i = 0; i < E.nI(k); i++) {
      isHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b><input data-is="' + i + '" data-f="k" value="' + esc(k.isk[i] || '') + '" placeholder="Kunci jawaban" style="flex:1;min-width:140px"' + dis + '><input type="number" data-is="' + i + '" data-f="s" value="' + k.iss[i] + '" min="0" step="0.5" style="width:80px"' + dis + '></div>';
    }
    return { pg: pgHtml, kk: kkHtml, bs: bsHtml, is: isHtml };
  }

  function refreshKunciGridDom(c) {
    if (!c) return;
    var k = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || ''), lk = isKeyLocked(), dis = lk ? ' disabled' : '', w = k.w;
    var sec = buildKunciSectionsHtml(k, dis);
    var pills = c.querySelector('#ljk-k-pills');
    if (pills) pills.innerHTML = buildKunciStatusPills(S.cfg.mapel, S.pk);
    var wLbl = c.querySelector('#ljk-w-sum');
    if (wLbl) wLbl.textContent = String((w.pg || 0) + (w.kk || 0) + (w.bs || 0) + (w.ur || 0));
    var pgB = c.querySelector('#ljk-pg-box'); if (pgB) pgB.innerHTML = sec.pg;
    var kkB = c.querySelector('#ljk-kk-box'); if (kkB) kkB.innerHTML = sec.kk;
    var bsB = c.querySelector('#ljk-bs-box'); if (bsB) bsB.innerHTML = sec.bs;
    var isB = c.querySelector('#ljk-is-box'); if (isB) isB.innerHTML = sec.is;
  }

  function renderKunciView(c) {
    var curJen = S.jen || '';
    var curSlot = E.keySlot(S.cfg.mapel, S.pk, curJen);
    var k = E.KPEdit(S, S.cfg.mapel, S.pk, curJen), w = k.w;
    var archRO = isLjkArchive();
    var lk = isKeyLocked(), dis = (lk || archRO) ? ' disabled' : '';
    var boot = global.SmartEduModule && global.SmartEduModule.state && global.SmartEduModule.state.boot;
    var hasOtherPer = !archRO && !!(boot && Array.isArray(boot.periods) && boot.periods.length > 1);
    var impactedCount = S.hasil.filter(function (h) {
      return h.mapel === S.cfg.mapel && (h.pk || 'A') === (S.pk || 'A') && (!curJen || E.gradeFromClass(h.kelas) === curJen);
    }).length;
    var ada = impactedCount > 0;
    var undoInfo = S.keyUndo && S.keyUndo[curSlot];
    var statusPills = buildKunciStatusPills(S.cfg.mapel, S.pk);
    var pgPreview = k.pg.slice(0, k.nPG).map(function (x) { return x || '-'; }).join('').replace(/-+$/, '');
    kcDirty = false;
    renderedPgPreview = pgPreview;
    var lockHtml = '<div class="card" style="border-color:' + (lk ? 'var(--ok)' : (ada ? 'var(--warn)' : 'var(--bd)')) + '">' +
      '<h3>' + UI.ico('lock', 15) + ' ' + (lk ? 'Kunci Terkunci' : 'Kunci Terbuka') + ' <span class="hint" style="font-weight:500">(' + esc(S.cfg.mapel) + ' · ' + esc(jenLabel(curJen)) + ' · Paket ' + esc(S.pk || 'A') + ')</span></h3>' +
      '<p class="hint">' + (lk ? 'Kunci sudah dipakai menilai ' + impactedCount + ' siswa dan terkunci agar nilai tidak berubah tanpa sengaja. Isi alasan di bawah lalu tekan <b>Buka Kunci</b> untuk mengubah/menimpa kunci lama.' : (ada ? 'Ada <b>' + impactedCount + ' hasil siswa</b> yang memakai kunci ini. Perubahan akan menimpa kunci lama dan otomatis menghitung ulang nilainya.' : 'Kunci otomatis terkunci setelah hasil pertama disimpan.')) + '</p>' +
      (lk ? '<label for="ljk-ka">Alasan membuka kunci</label><div class="row-wrap"><input id="ljk-ka" placeholder="mis. koreksi kunci no. 7" style="flex:1"><button class="btn btn-p" type="button" id="ljk-kbuka">Buka Kunci</button></div>' : '<button class="btn" type="button" id="ljk-kkunci">Kunci Sekarang</button>') +
      '</div>';

    var sec = buildKunciSectionsHtml(k, dis);

    var tpList = k.tp || [];
    var tpHtml = '<div class="card"><h3>Tujuan Pembelajaran (TP)</h3><p class="hint">Tandai tiap TP dengan nomor soal (contoh: 1-5, 8, 10) untuk paket ' + (S.pk === 'B' ? 'B' : 'A') + '.</p>' +
      tpList.map(function (t, idx) {
        var fields = [['pg', 'No. PG'], ['kk', 'No. Kompleks'], ['bs', 'No. B-S/R-TR'], ['is', 'No. Isian']].map(function (f) {
          return '<div><label>' + f[1] + '</label><input data-tp="' + idx + '" data-f="' + f[0] + '" value="' + esc(t[f[0]] || '') + '"' + dis + '></div>';
        }).join('');
        return '<div style="border:1px solid var(--bd);border-radius:10px;padding:10px;margin-bottom:8px">' +
          '<div class="row-wrap"><input data-tp="' + idx + '" data-f="kode" value="' + esc(t.kode) + '" style="width:90px"' + dis + '><input data-tp="' + idx + '" data-f="teks" value="' + esc(t.teks) + '" placeholder="Uraian TP / materi" style="flex:1;min-width:160px"' + dis + '><button class="btn sm btn-d" type="button" data-t="tpdel" data-n="' + idx + '"' + dis + '>Hapus</button></div>' +
          '<div class="grid4" style="margin-top:6px">' + fields + '</div></div>';
      }).join('') +
      '<button class="btn" type="button" data-t="tpadd"' + dis + '>' + UI.ico('plus', 15) + ' Tambah TP</button></div>';

    var bankL = S.bank || [];
    var bankHtml = '<div class="card"><h3>Bank Kunci & TP Lokal</h3><p class="hint">Simpan kunci beserta TP untuk dipakai ulang atau dibagikan ke guru lain via berkas JSON.</p>' +
      '<div class="row-wrap"><input id="ljk-bn" placeholder="mis. IPA Kelas 8 ASAS Ganjil" style="flex:1;min-width:180px"><button class="btn btn-p" type="button" id="ljk-bsimpan">Simpan Kunci Ini</button></div>' +
      (bankL.length ? '<div class="tw" style="margin-top:10px"><table class="tb"><thead><tr><th>Nama</th><th>Mapel</th><th>Aksi</th></tr></thead><tbody>' +
        bankL.map(function (b) {
          return '<tr><td><b>' + esc(b.nama) + '</b></td><td>' + esc(b.mapel) + '</td><td><button class="btn sm" type="button" data-bpakai="' + b.id + '"' + dis + '>Pakai</button> <button class="btn sm btn-d" type="button" data-bhapus="' + b.id + '">Hapus</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="hint">Belum ada simpanan.</p>') +
      '<div class="row-wrap" style="margin-top:10px"><button class="btn sm" type="button" id="ljk-bekspor">Unduh Bank (JSON)</button><input type="file" id="ljk-bf" accept=".json,application/json" style="width:auto"></div></div>';

    c.innerHTML =
      UI.pageHead('Kunci Jawaban & TP LJK', 'Atur kunci jawaban, bobot bagian soal, Tujuan Pembelajaran, dan kunci pengaman.') +
      lockHtml +
      '<div class="card"><h3>Pengaturan Kunci, Jenjang & Bobot</h3>' +
      '<div class="grid3">' +
      '<div><label>Mata pelajaran</label><select id="ljk-km">' + mapelOptions(S.cfg.mapel) + '</select></div>' +
      '<div><label>Jenjang Kelas</label><select id="ljk-kj">' + jenOptions(curJen, 'Umum (Cadangan Semua Kelas)') + '</select></div>' +
      '<div><label>Paket soal</label><select id="ljk-kp"><option' + (S.pk !== 'B' ? ' selected' : '') + '>A</option><option' + (S.pk === 'B' ? ' selected' : '') + '>B</option></select></div>' +
      '</div>' +
      '<div class="row-wrap" id="ljk-k-pills" style="margin-top:8px">' + statusPills + '</div>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn btn-p sm" type="button" id="ljk-ksave"' + dis + '>' + UI.ico('floppy-disk', 14) + ' Simpan Kunci &amp; Pengaturan</button><button class="btn sm" type="button" id="ljk-kpgonly"' + dis + ' title="Nonaktifkan bobot Kompleks/B-S/Isian agar kunci PG bernilai penuh 0-100">Mode PG Saja (100%)</button><button class="btn sm" type="button" id="ljk-salinab"' + (archRO ? ' disabled' : '') + '>Salin ke Paket B</button>' +
      (hasOtherPer ? '<button class="btn sm" type="button" id="ljk-copy-prev">' + UI.ico('copy', 14) + ' Salin Kunci dari Periode Lalu</button>' : '') +
      (curJen ? '<button class="btn sm" type="button" id="ljk-salinum"' + dis + '>Salin dari Umum ke ' + esc(jenLabel(curJen)) + '</button>' : '') +
      (undoInfo && undoInfo.key ? '<button class="btn sm" type="button" id="ljk-kundo"' + dis + ' title="Kembalikan kunci sebelum timpa terakhir (' + esc(undoInfo.desc || '') + ')">' + UI.ico('rotate-left', 14) + ' Kembalikan Kunci Sebelumnya</button>' : '') +
      '</div>' +
      '<p id="ljk-kstatus" class="hint" style="margin:6px 0 0">' + esc(cloudSyncStatus) + '</p>' +
      '<div class="grid4" style="margin-top:6px">' +
      '<div><label>Jumlah PG (maks 60)</label><input type="number" data-n="nPG" max="60" min="0" value="' + k.nPG + '"' + dis + '></div>' +
      '<div><label>PG Kompleks (maks 5)</label><input type="number" data-n="nKK" max="5" min="0" value="' + k.nKK + '"' + dis + '></div>' +
      '<div><label>Benar-Salah (maks 5)</label><input type="number" data-n="nBS" max="5" min="0" value="' + k.nBS + '"' + dis + '></div>' +
      '<div><label>Maks Uraian (jika isian 0)</label><input type="number" data-n="mu" min="0" value="' + k.mu + '"' + dis + '></div>' +
      '</div>' +
      '<label>Bobot skor (total <span id="ljk-w-sum">' + (w.pg + w.kk + w.bs + w.ur) + '</span>): PG / Kompleks / B-S / Isian-Uraian</label>' +
      '<div class="grid4">' +
      '<input type="number" data-w="pg" value="' + w.pg + '"' + dis + '>' +
      '<input type="number" data-w="kk" value="' + w.kk + '"' + dis + '>' +
      '<input type="number" data-w="bs" value="' + w.bs + '"' + dis + '>' +
      '<input type="number" data-w="ur" value="' + w.ur + '"' + dis + '>' +
      '</div></div>' +
      '<div class="card"><h3>Ketik Cepat Kunci PG</h3><label for="ljk-kc">Contoh: ABCDDABC (tanda - untuk soal tanpa kunci; kosongkan lalu Simpan untuk hapus PG)</label><div class="row-wrap"><input id="ljk-kc" autocapitalize="characters" autocomplete="off" value="' + esc(pgPreview) + '" style="flex:1"' + dis + '><button class="btn btn-p" type="button" id="ljk-kcap"' + dis + '>Terapkan</button></div></div>' +
      '<div class="card"><h3>I. Pilihan Ganda</h3><div class="ljk-k" id="ljk-pg-box">' + sec.pg + '</div></div>' +
      '<div class="card"><h3>II. Pilihan Ganda Kompleks</h3><div id="ljk-kk-box">' + sec.kk + '</div></div>' +
      '<div class="card"><h3>III. Benar-Salah / Relevan-Tidak Relevan</h3><p class="hint">Ketuk B/S di sebelah nomor untuk mengganti mode ke R/TR.</p><div id="ljk-bs-box">' + sec.bs + '</div></div>' +
      '<div class="card"><h3>IV. Isian (Nilai per Nomor)</h3><div class="grid2"><div><label>Jumlah isian (maks 20)</label><input type="number" data-n="nIS" min="0" max="20" value="' + (k.nIS || 0) + '"' + dis + '></div></div><div id="ljk-is-box">' + sec.is + '</div></div>' +
      tpHtml + bankHtml;

    bindKunciEvents(c);
  }

  function applyQuickKunciPg(silent) {
    var kcEl = document.getElementById('ljk-kc');
    if (!kcEl || isKeyLocked()) return false;
    var k = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '');
    var raw = (kcEl.value || '').toUpperCase().replace(/[^A-D\-]/g, '').slice(0, 60);
    var changed = kcDirty || (raw !== renderedPgPreview);
    if (silent && !changed) return false;
    if (!raw && !changed) return false;
    auditKeyChange(raw ? 'Ketik cepat kunci PG (' + raw.length + ' soal)' : 'Kunci PG dikosongkan');
    for (var i = 0; i < raw.length; i++) k.pg[i] = raw[i] === '-' ? '' : raw[i];
    for (var j = raw.length; j < 60; j++) k.pg[j] = '';
    k.nPG = raw.length;
    renderedPgPreview = raw.replace(/-+$/, '');
    kcDirty = false;
    var pgEl = document.querySelector('[data-n="nPG"]');
    if (pgEl) pgEl.value = k.nPG;
    return true;
  }

  function clampKeyField(field, val) {
    var n = Math.max(0, +val || 0);
    if (field === 'nPG') return Math.min(60, n);
    if (field === 'nKK' || field === 'nBS') return Math.min(5, n);
    if (field === 'nIS') return Math.min(20, n);
    return n;
  }

  function flushKunciDraft(cRoot, skipSave) {
    var root = cRoot || document.getElementById('content');
    if (!root || !root.querySelector('#ljk-km') || isKeyLocked()) return false;
    var dirty = false;
    var k = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '');
    var nEls = root.querySelectorAll('[data-n]');
    for (var i = 0; i < nEls.length; i++) {
      var nf = nEls[i].dataset.n;
      var val = clampKeyField(nf, nEls[i].value);
      if (k[nf] !== val) { k[nf] = val; dirty = true; }
    }
    var wEls = root.querySelectorAll('[data-w]');
    for (var j = 0; j < wEls.length; j++) {
      var wv = +wEls[j].value || 0;
      if (k.w[wEls[j].dataset.w] !== wv) { k.w[wEls[j].dataset.w] = wv; dirty = true; }
    }
    var isEls = root.querySelectorAll('[data-is]');
    for (var m = 0; m < isEls.length; m++) {
      var ii = +isEls[m].dataset.is;
      if (isEls[m].dataset.f === 'k') {
        if (k.isk[ii] !== isEls[m].value) { k.isk[ii] = isEls[m].value; dirty = true; }
      } else {
        var isv = Math.max(0, +isEls[m].value || 0);
        if (k.iss[ii] !== isv) { k.iss[ii] = isv; dirty = true; }
      }
    }
    var tpEls = root.querySelectorAll('[data-tp]');
    for (var p = 0; p < tpEls.length; p++) {
      var ti = +tpEls[p].dataset.tp, tf = tpEls[p].dataset.f;
      if (k.tp[ti] && k.tp[ti][tf] !== tpEls[p].value) { k.tp[ti][tf] = tpEls[p].value; dirty = true; }
    }
    if (applyQuickKunciPg(true)) dirty = true;
    if (dirty && !skipSave) saveState();
    return dirty;
  }

  function setKunciStatus(msg) {
    cloudSyncStatus = msg || '';
    var stEl = document.getElementById('ljk-kstatus');
    if (stEl) stEl.textContent = cloudSyncStatus;
  }

  function saveKunciWithFeedback(c, label) {
    var hasServer = !!(global.SEApp && global.SEApp.token && API.hasServer());
    clearTimeout(syncTimer);
    return saveState(true).then(function (ok) {
      if (!ok) {
        setKunciStatus('Gagal menyimpan ke penyimpanan perangkat.');
        return false;
      }
      if (hasServer && navigator.onLine) {
        setKunciStatus(label + ' tersimpan di perangkat — menyinkronkan ke Google Sheets...');
        return syncToCloud(true).then(function (synced) {
          var jam = new Date().toLocaleTimeString('id-ID');
          if (synced) {
            setKunciStatus(label + ' tersimpan & disinkronkan ke Google Sheets (' + jam + ').');
            UI.toast(label + ' tersimpan & disinkronkan.', 'ok');
          } else {
            setKunciStatus(label + ' tersimpan lokal (' + jam + ') — antre sinkron cloud.');
            UI.toast(label + ' tersimpan lokal (antre sinkron cloud).', 'ok');
          }
          return true;
        });
      }
      if (hasServer) ST.queuePush({ type: 'ljkSync', ts: S.ts });
      var jamLoc = new Date().toLocaleTimeString('id-ID');
      setKunciStatus(label + ' tersimpan lokal (' + jamLoc + ')' + (hasServer ? ' · otomatis sinkron saat online' : '') + '.');
      UI.toast(label + ' tersimpan.', 'ok');
      return true;
    });
  }

  function bindKunciEvents(c) {
    activeKunciCtx = c;
    var kb = c.querySelector('#ljk-kbuka');
    if (kb) {
      kb.onclick = function () {
        var a = (document.getElementById('ljk-ka').value || '').trim();
        if (a.length < 5) return UI.toast('Isi alasan minimal 5 huruf.', 'err');
        var slot = lkKey();
        S.lock[slot] = false;
        markKeyChanged(slot, null);
        addAudit('Buka kunci', S.cfg.mapel + ' (' + jenLabel(S.jen) + ') paket ' + (S.pk || 'A') + '. Alasan: ' + a);
        cloudSyncStatus = 'Kunci dibuka — ubah kunci lalu klik Simpan Kunci & Pengaturan untuk menimpa.';
        saveState();
        UI.toast('Kunci dibuka. Perubahan dicatat.', 'ok');
        renderKunciView(c);
        var kcFocus = document.getElementById('ljk-kc');
        if (kcFocus) kcFocus.focus();
      };
    }
    var kk = c.querySelector('#ljk-kkunci');
    if (kk) {
      kk.onclick = function () {
        var slot = lkKey(), beforeSnap = snapshotSlotKey(slot);
        flushKunciDraft(c, true);
        S.lock[slot] = true;
        markKeyChanged(slot, beforeSnap, 'Kunci sebelum dikunci');
        addAudit('Kunci dikunci', S.cfg.mapel + ' (' + jenLabel(S.jen) + ') paket ' + (S.pk || 'A'));
        cloudSyncStatus = '';
        saveState();
        UI.toast('Kunci dikunci.', 'ok');
        renderKunciView(c);
      };
    }
    c.querySelector('#ljk-ksave').onclick = function () {
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      var slot = lkKey(), beforeSnap = snapshotSlotKey(slot);
      var changed = flushKunciDraft(c, true);
      if (changed) {
        markKeyChanged(slot, beforeSnap, 'Sebelum Simpan Kunci');
        auditKeyChange('Simpan perubahan kunci');
      } else {
        S.keyTs = S.keyTs || {};
        S.keyTs[slot] = Math.max(Number(S.keyTs[slot] || 0), nextTs());
      }
      renderKunciView(c);
      saveKunciWithFeedback(c, 'Kunci ' + S.cfg.mapel + ' (' + jenLabel(S.jen) + ' · Paket ' + (S.pk || 'A') + ')');
    };
    c.querySelector('#ljk-kpgonly').onclick = function () {
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      var slot = lkKey(), beforeSnap = snapshotSlotKey(slot);
      flushKunciDraft(c, true);
      var k = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '');
      k.nKK = 0; k.nBS = 0; k.nIS = 0; k.mu = 0;
      k.w = { pg: 100, kk: 0, bs: 0, ur: 0 };
      markKeyChanged(slot, beforeSnap, 'Sebelum Mode PG Saja');
      auditKeyChange('Atur ke Mode PG Saja (100%)');
      renderKunciView(c);
      saveKunciWithFeedback(c, 'Mode PG Saja 100%');
    };
    var undoBtn = c.querySelector('#ljk-kundo');
    if (undoBtn) {
      undoBtn.onclick = function () {
        if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
        var slot = lkKey(), curSnap = snapshotSlotKey(slot);
        var info = S.keyUndo && S.keyUndo[slot];
        if (!info || !info.key) return;
        S.keys[slot] = JSON.parse(JSON.stringify(info.key));
        E.ensureKey(S, slot);
        S.keyUndo[slot] = { at: nextTs(), desc: 'Cadangan sebelum pemulihan', key: curSnap };
        S.keyTs = S.keyTs || {}; S.keyTs[slot] = nextTs();
        auditKeyChange('Kembalikan kunci sebelumnya');
        renderKunciView(c);
        saveKunciWithFeedback(c, 'Kunci sebelumnya dipulihkan');
      };
    }
  function openCopyKeysModal(c) {
    if (isLjkArchive()) return UI.toast('Mode Arsip (Hanya Baca): Kunci periode lalu tidak dapat diubah.', 'err');
    var boot = global.SmartEduModule && global.SmartEduModule.state && global.SmartEduModule.state.boot;
    var cur = getLjkPeriod() || {};
    var others = ((boot && boot.periods) || []).filter(function (p) {
      return !(p.academic_year === cur.academic_year && p.semester === cur.semester);
    });
    if (!others.length) return UI.toast('Belum ada periode lain untuk disalin.', 'err');
    var ctx = global.SEApp && global.SEApp.user ? global.SEApp.user : null;
    var baseUid = ctx ? ('ljk26_' + (ctx.id || ctx.name || 'guru')) : 'ljk26_offline';
    var selOpts = others.map(function (p) {
      var v = p.academic_year + '|' + p.semester;
      return '<option value="' + esc(v) + '">TP ' + esc(p.academic_year) + ' — ' + esc(p.semester) + '</option>';
    }).join('');
    UI.modal({
      title: 'Salin Kunci Jawaban LJK dari Periode Lain',
      okLabel: 'Salin Kunci Sekarang',
      body: '<p class="hint" style="margin-top:8px">Menyalin <b>hanya kunci jawaban &amp; TP</b> (hasil koreksi siswa tidak ikut disalin) ke <b>' + esc(cur.semester || '') + ' ' + esc(cur.academic_year || '') + '</b>.</p>' +
        '<label>Periode Sumber</label><select class="inp" id="ljk_cp_src">' + selOpts + '</select>' +
        '<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" id="ljk_cp_ovw"> Timpa kunci mapel/paket yang sudah terisi di periode aktif</label>',
      onOk: function () {
        var srcEl = document.getElementById('ljk_cp_src');
        var ovwEl = document.getElementById('ljk_cp_ovw');
        var val = srcEl ? srcEl.value : '';
        var ovw = !!(ovwEl && ovwEl.checked);
        var parts = val.split('|'), fromAy = parts[0], fromSem = parts[1];
        var srcSlug = periodSlugFrom(fromAy, fromSem);
        var token = global.SEApp ? global.SEApp.token : null;
        function applyCopiedKeys(srcKeys, srcLock, srcUndo, srcTpl, srcBank) {
          var copied = 0;
          S.keys = S.keys || {}; S.lock = S.lock || {}; S.keyTs = S.keyTs || {}; S.keyUndo = S.keyUndo || {};
          Object.keys(srcKeys || {}).forEach(function (slot) {
            var kObj = srcKeys[slot];
            if (!E.hasKeyContent(kObj)) return;
            if (!ovw && E.hasKeyContent(S.keys[slot])) return;
            if (S.lock && S.lock[slot]) return;
            S.keys[slot] = JSON.parse(JSON.stringify(kObj));
            E.ensureKey(S, slot);
            S.keyTs[slot] = nextTs();
            if (srcUndo && srcUndo[slot]) S.keyUndo[slot] = JSON.parse(JSON.stringify(srcUndo[slot]));
            copied++;
          });
          if (!S.tpl.length && Array.isArray(srcTpl) && srcTpl.length) S.tpl = JSON.parse(JSON.stringify(srcTpl));
          if (!S.bank.length && Array.isArray(srcBank) && srcBank.length) S.bank = JSON.parse(JSON.stringify(srcBank));
          if (!copied) throw new Error('Tidak ada kunci baru untuk disalin (centang Timpa jika ingin mengganti kunci yang sudah ada).');
          addAudit('Salin kunci dari periode lalu', fromSem + ' ' + fromAy + ' (' + copied + ' slot)');
          saveState();
          renderKunciView(c);
          UI.toast(copied + ' kunci jawaban berhasil disalin dari ' + fromSem + ' ' + fromAy + '.', 'ok');
        }
        return ST.get(baseUid + '_' + srcSlug).then(function (locData) {
          if (locData && locData.keys && Object.keys(locData.keys).some(function (sl) { return E.hasKeyContent(locData.keys[sl]); })) {
            return applyCopiedKeys(locData.keys, locData.lock, locData.keyUndo, locData.tpl, locData.bank);
          }
          if (!token || !API.hasServer()) throw new Error('Belum ada data kunci pada periode tersebut di perangkat.');
          return API.call(token, 'ljkCopyKeys', { from_ay: fromAy, from_sem: fromSem }).then(function (r) {
            return applyCopiedKeys(r.keys, r.lock, r.keyUndo, r.tpl, r.bank);
          });
        });
      }
    });
  }

    var cpPrev = c.querySelector('#ljk-copy-prev');
    if (cpPrev) cpPrev.onclick = function () { openCopyKeysModal(c); };
    c.querySelector('#ljk-salinab').onclick = function () {
      if (isLjkArchive()) return UI.toast('Mode Arsip (Hanya Baca).', 'err');
      flushKunciDraft(c, true);
      var dstSlot = E.keySlot(S.cfg.mapel, 'B', S.jen || '');
      if (S.lock && S.lock[dstSlot]) return UI.toast(LOCK_MSG, 'err');
      var beforeDst = snapshotSlotKey(dstSlot);
      S.keys[dstSlot] = JSON.parse(JSON.stringify(E.KPEdit(S, S.cfg.mapel, 'A', S.jen || '')));
      S.pk = 'B';
      E.ensureKey(S, dstSlot);
      markKeyChanged(dstSlot, beforeDst, 'Sebelum Salin ke Paket B');
      renderKunciView(c);
      saveKunciWithFeedback(c, 'Kunci Paket B');
    };
    var salUm = c.querySelector('#ljk-salinum');
    if (salUm) {
      salUm.onclick = function () {
        if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
        var slot = lkKey(), beforeSnap = snapshotSlotKey(slot);
        S.keys[slot] = JSON.parse(JSON.stringify(E.KPEdit(S, S.cfg.mapel, S.pk, '')));
        E.ensureKey(S, slot);
        markKeyChanged(slot, beforeSnap, 'Sebelum Salin dari Umum');
        auditKeyChange('Timpa dari Umum');
        renderKunciView(c);
        saveKunciWithFeedback(c, 'Kunci dari Umum ke ' + jenLabel(S.jen));
      };
    }
    c.querySelector('#ljk-kcap').onclick = function () {
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      var slot = lkKey(), beforeSnap = snapshotSlotKey(slot);
      var applied = applyQuickKunciPg(false);
      var kNow = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '');
      if (!applied && !E.hasKeyContent(kNow)) return UI.toast('Ketik huruf kunci A-D pada kolom di samping.', 'err');
      markKeyChanged(slot, beforeSnap, 'Sebelum Terapkan PG');
      refreshKunciGridDom(c);
      saveKunciWithFeedback(c, 'Kunci PG ' + S.cfg.mapel + ' (' + jenLabel(S.jen) + ')');
    };
    var kcEl = c.querySelector('#ljk-kc');
    if (kcEl) {
      kcEl.oninput = function () { kcDirty = true; };
      kcEl.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); c.querySelector('#ljk-kcap').click(); } };
    }
    c.querySelector('#ljk-bsimpan').onclick = function () {
      flushKunciDraft(c);
      S.bank.push({
        id: '' + Date.now(),
        nama: (document.getElementById('ljk-bn').value || '').trim() || ('Kunci ' + S.cfg.mapel + ' ' + jenLabel(S.jen)),
        mapel: S.cfg.mapel + (S.jen ? ' (Kelas ' + S.jen + ')' : ''),
        key: JSON.parse(JSON.stringify(E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '')))
      });
      saveState();
      renderKunciView(c);
    };
    c.querySelector('#ljk-bekspor').onclick = function () {
      downloadBlob('Bank-Soal-LJK.json', JSON.stringify({ app: 'koreksi-ljk-bank', v: 1, bank: S.bank || [] }));
    };
    c.querySelector('#ljk-bf').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        var n = 0;
        var j = JSON.parse(t);
        if (j.app !== 'koreksi-ljk-bank' || !Array.isArray(j.bank)) throw new Error('Format bank tidak valid.');
        j.bank.forEach(function (b) {
          if (b && b.key && b.nama) {
            S.bank.push({ id: '' + Date.now() + (n++), nama: String(b.nama), mapel: String(b.mapel || ''), key: b.key });
          }
        });
        saveState();
        UI.toast(n + ' simpanan kunci diimpor.', 'ok');
        if (c.querySelector('#ljk-km')) renderKunciView(c);
      }).catch(function (err) { UI.toast(err.message, 'err'); });
    };

    c.onclick = function (e) {
      var pakai = e.target.closest('button[data-bpakai]');
      if (pakai) {
        if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
        var q = S.bank.find(function (x) { return x.id === pakai.dataset.bpakai; });
        if (!q) return;
        if (!pakai.dataset.s) { pakai.dataset.s = '1'; pakai.textContent = 'Ketuk lagi: Timpa'; return; }
        var slot = lkKey(), beforeSnap = snapshotSlotKey(slot);
        S.keys[slot] = JSON.parse(JSON.stringify(q.key));
        E.ensureKey(S, slot);
        markKeyChanged(slot, beforeSnap, 'Sebelum Timpa Bank (' + q.nama + ')');
        auditKeyChange('Timpa dari Bank Kunci (' + q.nama + ')');
        renderKunciView(c);
        saveKunciWithFeedback(c, 'Kunci ' + S.cfg.mapel + ' dari Bank');
        return;
      }
      var hapus = e.target.closest('button[data-bhapus]');
      if (hapus) {
        if (!hapus.dataset.s) { hapus.dataset.s = '1'; hapus.textContent = 'Yakin?'; return; }
        S.bank = S.bank.filter(function (x) { return x.id !== hapus.dataset.bhapus; });
        saveState();
        renderKunciView(c);
        return;
      }
      var b = e.target.closest('button[data-t]');
      if (!b) return;
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      var slotB = lkKey(), beforeB = snapshotSlotKey(slotB);
      var k = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || ''), n = +b.dataset.n, v = b.dataset.v, typ = b.dataset.t;
      if (typ === 'pg') k.pg[n] = k.pg[n] === v ? '' : v;
      else if (typ === 'kk') {
        var l = k.kk[n], p = l.indexOf(+v);
        if (p < 0) l.push(+v); else l.splice(p, 1);
      } else if (typ === 'tpadd') k.tp.push({ kode: 'TP' + (k.tp.length + 1), teks: '', pg: '', kk: '', bs: '', is: '' });
      else if (typ === 'tpdel') k.tp.splice(n, 1);
      else if (typ === 'bl') k.bl[n] = k.bl[n] === 'RT' ? 'BS' : 'RT';
      else {
        var curV = k.bs[n][+v];
        k.bs[n][+v] = curV === '' ? 'B' : (curV === 'B' ? 'S' : '');
      }
      markKeyChanged(slotB, null);
      auditKeyChange('Kunci diubah (' + typ + ')');
      saveState();
      renderKunciView(c);
    };

    c.oninput = function (e) {
      var t = e.target;
      if (t.id === 'ljk-kc' || t.id === 'ljk-bn' || t.id === 'ljk-ka' || t.id === 'ljk-bf') return;
      if (isKeyLocked()) return;
      if (t.dataset.tp !== undefined) {
        E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '').tp[+t.dataset.tp][t.dataset.f] = t.value;
      } else if (t.dataset.is !== undefined && t.dataset.f === 'k') {
        E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '').isk[+t.dataset.is] = t.value;
      } else return;
      markKeyChanged(lkKey(), null);
      clearTimeout(kunciSaveTimer);
      kunciSaveTimer = setTimeout(function () { saveState(); }, 400);
    };

    c.onchange = function (e) {
      var t = e.target;
      if (t.id === 'ljk-km') { flushKunciDraft(c); cloudSyncStatus = ''; S.cfg.mapel = t.value; saveState(); renderKunciView(c); return; }
      if (t.id === 'ljk-kj') { flushKunciDraft(c); cloudSyncStatus = ''; S.jen = t.value; saveState(); renderKunciView(c); return; }
      if (t.id === 'ljk-kp') { flushKunciDraft(c); cloudSyncStatus = ''; S.pk = t.value; saveState(); renderKunciView(c); return; }
      if (t.id === 'ljk-bf' || t.id === 'ljk-bn' || t.id === 'ljk-ka') return;
      if (isKeyLocked()) { UI.toast(LOCK_MSG, 'err'); renderKunciView(c); return; }
      var slotC = lkKey(), beforeC = snapshotSlotKey(slotC);
      if (t.id === 'ljk-kc') {
        if (applyQuickKunciPg(false)) { markKeyChanged(slotC, beforeC, 'Sebelum ketik cepat PG'); refreshKunciGridDom(c); saveState(); }
        return;
      }
      if (t.dataset.tp !== undefined) {
        E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '').tp[+t.dataset.tp][t.dataset.f] = t.value;
        markKeyChanged(slotC, null);
        saveState();
        return;
      }
      if (t.dataset.is !== undefined) {
        var kq = E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || ''), ii = +t.dataset.is;
        if (t.dataset.f === 'k') kq.isk[ii] = t.value; else kq.iss[ii] = Math.max(0, +t.value || 0);
        markKeyChanged(slotC, null);
        auditKeyChange('Kunci isian diubah');
        refreshKunciGridDom(c);
        saveState();
        return;
      }
      if (t.dataset.n) {
        var cv = clampKeyField(t.dataset.n, t.value);
        t.value = cv;
        E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '')[t.dataset.n] = cv;
        markKeyChanged(slotC, null);
        auditKeyChange('Jumlah soal diubah (' + t.dataset.n + ')');
        refreshKunciGridDom(c);
        saveState();
        return;
      }
      if (t.dataset.w) {
        E.KPEdit(S, S.cfg.mapel, S.pk, S.jen || '').w[t.dataset.w] = +t.value || 0;
        markKeyChanged(slotC, null);
        auditKeyChange('Bobot kunci diubah');
        refreshKunciGridDom(c);
        saveState();
      }
    };
  }

  /* ==================================================================
     TAB 3: HASIL KOREKSI, KATROL & KIRIM KE SMARTEDU (`ljk-hasil`)
     ================================================================== */
  function renderHasilView(c) {
    var L = getFilteredScored(), v = L.map(function (x) { return x.fin; });
    var avg = v.length ? (v.reduce(function (a, b) { return a + b; }, 0) / v.length) : 0;
    var kkm = Number(S.cfg.kkm || 75);
    var tuntas = v.filter(function (x) { return x >= kkm; }).length;
    var maxV = v.length ? Math.max.apply(null, v) : 0;
    var minV = v.length ? Math.min.apply(null, v) : 0;

    var kpis = [
      ['Peserta', L.length, 'users', '#4f46e5'],
      ['Rata-Rata', avg.toFixed(1), 'chart-column', '#0b8fd6'],
      ['Tuntas (KKM ' + kkm + ')', tuntas, 'circle-check', '#059669'],
      ['Tertinggi / Terendah', fm1(maxV) + ' / ' + fm1(minV), 'award', '#d97706']
    ];

    var clsList = getAllClasses().filter(function (nm) {
      return !S.fmJen || S.fmJen === 'all' || E.gradeFromClass(nm) === S.fmJen;
    });
    var emptyMsg = S.hasil.length
      ? 'Tidak ada hasil yang cocok dengan filter aktif (' + S.hasil.length + ' hasil tersimpan pada filter/kelas/mapel lain). <button class="btn sm" type="button" id="ljk-reset-flt" style="margin-left:6px">Tampilkan Semua</button>'
      : 'Belum ada hasil koreksi. Pindai LJK atau gunakan Entri Manual di menu Pindai LJK.';

    var archRO = isLjkArchive();
    var rowsHtml = L.length ? L.map(function (x) {
      return '<tr><td><b>' + esc(x.nama) + '</b>' + (x.tgl ? '<div class="hint" style="margin:0">' + fmtT(x.tgl) + '</div>' : '') + '</td>' +
        '<td>' + esc(x.kelas || '-') + '</td>' +
        '<td>' + esc(x.mapel) + (x.pk === 'B' ? ' (B)' : '') + '</td>' +
        '<td><b style="font-size:15px">' + fm1(x.fin) + '</b>' + (x.fin !== x.n.tot ? '<div class="hint" style="margin:0">awal ' + fm1(x.n.tot) + '</div>' : '') + '</td>' +
        '<td><div class="row-wrap">' +
        (x.foto ? '<button class="btn sm" type="button" data-foto="' + x.id + '">Foto</button>' : '') +
        (archRO ? '' : '<button class="btn sm" type="button" data-ubah="' + x.id + '">Ubah</button>') +
        '<button class="btn sm" type="button" data-lembar="' + x.id + '">Lembar</button>' +
        (archRO ? '' : '<button class="btn sm btn-d" type="button" data-del="' + x.id + '">Hapus</button>') +
        '</div></td></tr>';
    }).join('') : '<tr><td colspan="5" class="hint" style="text-align:center;padding:24px">' + emptyMsg + '</td></tr>';

    c.innerHTML =
      UI.pageHead('Hasil Koreksi & Katrol LJK', 'Rekap nilai, kirim otomatis ke Buku Nilai SmartEdu, katrol nilai, dan unduh dokumen.',
        archRO ? '' : '<button class="btn btn-g" type="button" id="ljk-push-grades">' + UI.ico('cloud-arrow-up', 15) + ' Kirim ke Buku Nilai</button>') +
      '<div class="kpi-grid">' + kpis.map(function (x) {
        return '<div class="sc"><div class="ic" style="background:' + x[3] + '">' + UI.ico(x[2], 18) + '</div><div><b>' + x[1] + '</b><span>' + x[0] + '</span></div></div>';
      }).join('') + '</div>' +
      '<div class="card">' +
      '<div class="toolbar">' +
      '<div><label>Filter Mata Pelajaran</label><select id="ljk-fm"><option value="all">Semua Mata Pelajaran</option>' + mapelOptions(S.fm) + '</select></div>' +
      '<div><label>Filter Jenjang</label><select id="ljk-fj"><option value="all">Semua Jenjang</option><option value="7"' + (S.fmJen === '7' ? ' selected' : '') + '>Kelas 7</option><option value="8"' + (S.fmJen === '8' ? ' selected' : '') + '>Kelas 8</option><option value="9"' + (S.fmJen === '9' ? ' selected' : '') + '>Kelas 9</option></select></div>' +
      '<div><label>Filter Kelas</label><select id="ljk-fcls"><option value="all">Semua Kelas</option>' + clsList.map(function (nm) { return '<option value="' + esc(nm) + '"' + (S.fmCls === nm ? ' selected' : '') + '>' + esc(nm) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Ukuran Kertas</label><select id="ljk-kt"><option' + (S.kertas !== 'F4' ? ' selected' : '') + '>A4</option><option' + (S.kertas === 'F4' ? ' selected' : '') + '>F4</option></select></div>' +
      '<div><label>Orientasi</label><select id="ljk-ori"><option value="landscape"' + (S.ori !== 'portrait' ? ' selected' : '') + '>Mendatar</option><option value="portrait"' + (S.ori === 'portrait' ? ' selected' : '') + '>Tegak</option></select></div>' +
      '</div>' +
      '<div class="tw"><table class="tb"><thead><tr><th>Nama Peserta</th><th>Kelas</th><th>Mata Pelajaran</th><th>Nilai</th><th>Aksi</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="row-wrap" style="margin-top:12px">' +
      '<button class="btn btn-p" type="button" data-dl="pdf">' + UI.ico('file-lines', 15) + ' Unduh PDF</button>' +
      '<button class="btn" type="button" data-dl="docx">Unduh Word</button>' +
      '<button class="btn" type="button" data-dl="xlsx">Unduh Excel</button>' +
      '<button class="btn" type="button" data-dl="csv">Unduh CSV</button>' +
      '<button class="btn btn-sky" type="button" id="ljk-lembar-all">Lembar Siswa (PDF)</button>' +
      '<button class="btn" type="button" id="ljk-salin">Salin Rekap</button>' +
      '</div>' +
      '<textarea id="ljk-ta" hidden style="margin-top:8px;height:110px"></textarea>' +
      '</div>' +
      buildKatrolCard() +
      buildAuditCard() +
      '<div class="card"><div class="ljk-ttd"><div>Mengetahui,<br>Kepala Sekolah<br><br><br><b><u>' + esc(S.cfg.kepsek) + '</u></b><br>NIP. ' + esc(S.cfg.nipK) + '</div>' +
      '<div>Guru Mata Pelajaran<br>' + (S.fm === 'all' ? '' : esc(S.fm)) + '<br><br><br><b><u>' + esc(S.cfg.guru) + '</u></b><br>NIP. ' + esc(S.cfg.nipG) + '</div></div></div>';

    bindHasilEvents(c);
  }

  function buildKatrolCard() {
    var m = S.fm, archRO = isLjkArchive(), disK = archRO ? ' disabled' : '';
    if (m === 'all') return '<div class="card"><h3>Katrol Nilai</h3><p class="hint">Pilih satu mata pelajaran di filter atas untuk mengatur katrol nilai.</p></div>';
    var klMap = {};
    S.hasil.filter(function (h) { return h.mapel === m; }).forEach(function (h) { if (h.kelas) klMap[h.kelas] = 1; });
    var kl = Object.keys(klMap).sort();
    var sk = (S.kk && kl.indexOf(S.kk) >= 0) ? S.kk : '';
    var key = m + '|' + sk;
    var c = (S.kat && S.kat[key]) || { m: 'none', on: false, nd: true, cap: 100, fl: 0, r: 'int' };
    var scopeRows = S.hasil.filter(function (h) {
      return h.mapel === m && (!sk || (h.kelas || '') === sk) && (!S.fmJen || S.fmJen === 'all' || E.gradeFromClass(h.kelas) === S.fmJen);
    }).map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk, h.kelas)) });
    });
    var rows = E.katHitung(S, scopeRows, c);
    var kkm = Number(S.cfg.kkm || 75);
    function sumStats(arr) {
      if (!arr.length) return null;
      return [
        arr.reduce(function (s, v) { return s + v; }, 0) / arr.length,
        Math.max.apply(null, arr),
        Math.min.apply(null, arr),
        arr.filter(function (v) { return v >= kkm; }).length
      ];
    }
    var b = sumStats(rows.map(function (x) { return x.n.tot; }));
    var z = sumStats(rows.map(function (x) { return x.fin; }));
    function inp(f, l, v) { return '<div><label>' + l + '</label><input type="number" data-kat="' + f + '" value="' + (v === undefined ? '' : v) + '" step="any"></div>'; }
    function opt2(v, l) { return '<option value="' + v + '"' + (c.m === v ? ' selected' : '') + '>' + l + '</option>'; }

    var params = '';
    if (c.m !== 'none') {
      params = '<div class="grid3" style="margin-top:8px">' +
        (c.m === 'tambah' ? inp('p', 'Poin ditambahkan', c.p) : '') +
        (c.m === 'rata' ? inp('t', 'Rata-rata target', c.t) : '') +
        (c.m === 'skala' ? inp('a', 'Terendah baru', c.a) + inp('b', 'Tertinggi baru', c.b) : '') +
        (c.m === 'kkm' ? inp('f', 'Persen mendekati KKM', c.f) : '') +
        inp('cap', 'Nilai maksimum', c.cap) + inp('fl', 'Nilai minimum', c.fl) +
        '<div><label>Pembulatan</label><select data-kat="r"' + disK + '><option value="int"' + (c.r !== 'd1' ? ' selected' : '') + '>Bilangan bulat</option><option value="d1"' + (c.r === 'd1' ? ' selected' : '') + '>Satu desimal</option></select></div></div>' +
        '<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-kat="nd" ' + (c.nd !== false ? 'checked' : '') + disK + '> Tidak boleh menurunkan nilai awal</label>' +
        '<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-kat="on" ' + (c.on ? 'checked' : '') + disK + '> <b>Terapkan ke Rekap & Analisis</b></label>' +
        '<label>Dasar atau catatan kebijakan (tercetak di dokumen)</label><textarea data-kat="cat" rows="2"' + disK + '>' + esc(c.cat || '') + '</textarea>';
    }

    var preview = b ? '<h4 style="margin-top:12px">Pratinjau (' + rows.length + ' peserta)</h4><div class="tw"><table class="tb"><thead><tr><th>Ukuran</th><th>Awal</th><th>Akhir</th></tr></thead><tbody>' +
      '<tr><td>Rata-rata</td><td>' + f2(b[0], 1) + '</td><td>' + f2(z[0], 1) + '</td></tr>' +
      '<tr><td>Tertinggi</td><td>' + fm1(b[1]) + '</td><td>' + fm1(z[1]) + '</td></tr>' +
      '<tr><td>Terendah</td><td>' + fm1(b[2]) + '</td><td>' + fm1(z[2]) + '</td></tr>' +
      '<tr><td>Tuntas (KKM ' + kkm + ')</td><td>' + b[3] + ' / ' + rows.length + '</td><td>' + z[3] + ' / ' + rows.length + '</td></tr>' +
      '</tbody></table></div><div class="row-wrap" style="margin-top:10px"><button class="btn btn-p" type="button" id="ljk-kat-pdf">Cetak Daftar Nilai (PDF)</button><button class="btn" type="button" id="ljk-kat-xlsx">Unduh Excel</button></div>' : '';

    return '<div class="card" id="ljk-kat"><h3>Katrol Nilai</h3><p class="hint">Nilai awal tetap tersimpan; katrol menghitung nilai akhir sesuai kebijakan.</p>' +
      '<div class="grid2"><div><label>Berlaku untuk</label><select data-kat="scope"><option value="">Semua kelas</option>' + kl.map(function (x) { return '<option' + (sk === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Metode</label><select data-kat="m"' + disK + '>' + opt2('none', 'Tanpa katrol') + opt2('tambah', 'Tambah poin tetap') + opt2('rata', 'Geser rata-rata ke target') + opt2('skala', 'Skala linear rentang nilai') + opt2('kkm', 'Naikkan di bawah KKM sebagian') + opt2('akar', 'Akar kuadrat (10 x akar)') + '</select></div></div>' +
      params + preview + '</div>';
  }

  function buildAuditCard() {
    var L = (S.audit || []).slice(-15).reverse();
    return '<div class="card"><h3>Riwayat Perubahan (Audit Log)</h3><p class="hint">Mencatat perubahan hasil, penghapusan, buka/tutup kunci (maks 300 catatan).</p>' +
      (L.length ? '<div class="tw"><table class="tb"><thead><tr><th>Waktu</th><th>Oleh</th><th>Aksi</th><th>Keterangan</th></tr></thead><tbody>' +
        L.map(function (x) { return '<tr><td>' + UI.fmtDT(x.t) + '</td><td>' + esc(x.oleh) + '</td><td>' + esc(x.aksi) + '</td><td>' + esc(x.ket) + '</td></tr>'; }).join('') +
        '</tbody></table></div><div style="margin-top:10px"><button class="btn sm" type="button" id="ljk-aud-xlsx">Unduh Riwayat (Excel)</button></div>' : '<p class="hint">Belum ada catatan perubahan.</p>') +
      '</div>';
  }

  function bindHasilEvents(c) {
    c.querySelector('#ljk-fm').onchange = function (e) { S.fm = e.target.value; saveState(); renderHasilView(c); };
    c.querySelector('#ljk-fj').onchange = function (e) { S.fmJen = e.target.value; S.fmCls = 'all'; saveState(); renderHasilView(c); };
    c.querySelector('#ljk-fcls').onchange = function (e) { S.fmCls = e.target.value; saveState(); renderHasilView(c); };
    var rstBtn = c.querySelector('#ljk-reset-flt');
    if (rstBtn) rstBtn.onclick = function () { S.fm = 'all'; S.fmJen = 'all'; S.fmCls = 'all'; saveState(); renderHasilView(c); };
    c.querySelector('#ljk-kt').onchange = function (e) { S.kertas = e.target.value; saveState(); };
    c.querySelector('#ljk-ori').onchange = function (e) { S.ori = e.target.value; saveState(); };
    c.querySelector('#ljk-salin').onclick = function () {
      var t = ['No\tNama\tKelas\tMapel\tNilai'].concat(getFilteredScored().map(function (x, i) { return [i + 1, x.nama, x.kelas, x.mapel, x.fin].join('\t'); })).join('\n');
      var ta = c.querySelector('#ljk-ta');
      ta.hidden = false; ta.value = t; ta.select();
      try { navigator.clipboard.writeText(t); UI.toast('Rekap disalin ke clipboard.', 'ok'); } catch (e) {}
    };
    c.querySelector('#ljk-lembar-all').onclick = function () { exportLembarPdf(getFilteredScored(), 'Lembar-Siswa-' + (S.fm === 'all' ? 'Semua' : S.fm) + '.pdf'); };
    c.querySelector('#ljk-push-grades').onclick = openPushToSmartEduModal;

    var audBtn = c.querySelector('#ljk-aud-xlsx');
    if (audBtn) {
      audBtn.onclick = function () {
        ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () {
          var L = S.audit || [];
          var wb = global.XLSX.utils.book_new();
          global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([[S.cfg.sekolah], ['Riwayat Perubahan - ' + S.cfg.guru], [], ['Waktu', 'Oleh', 'Aksi', 'Keterangan']].concat(L.map(function (x) { return [new Date(x.t).toLocaleString('id-ID'), x.oleh, x.aksi, x.ket]; }))), 'Riwayat');
          downloadBlob('Riwayat-Perubahan-LJK.xlsx', global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
        });
      };
    }

    var kp = c.querySelector('#ljk-kat-pdf'), kx = c.querySelector('#ljk-kat-xlsx');
    if (kp) kp.onclick = function () { exportKatrol('pdf'); };
    if (kx) kx.onclick = function () { exportKatrol('xlsx'); };

    var katBox = c.querySelector('#ljk-kat');
    if (katBox) {
      katBox.onchange = function (e) {
        var t = e.target, f = t.dataset && t.dataset.kat;
        if (!f || S.fm === 'all') return;
        if (f === 'scope') { S.kk = t.value; saveState(); return renderHasilView(c); }
        var key = S.fm + '|' + (S.kk || '');
        S.kat = S.kat || {};
        var cfg = S.kat[key] || (S.kat[key] = { m: 'none', on: false, nd: true, cap: 100, fl: 0, r: 'int' });
        if (f === 'm') {
          cfg.m = t.value;
          var defs = { tambah: { p: 5 }, rata: { t: 80 }, skala: { a: 60, b: 100 }, kkm: { f: 50 } }[cfg.m];
          if (defs) Object.keys(defs).forEach(function (k2) { if (cfg[k2] === undefined) cfg[k2] = defs[k2]; });
          if (cfg.m === 'none') cfg.on = false;
        } else if (f === 'nd' || f === 'on') cfg[f] = t.checked;
        else cfg[f] = t.value;
        saveState();
        renderHasilView(c);
      };
    }

    c.onclick = function (e) {
      var dl = e.target.closest('button[data-dl]');
      if (dl) { exportRekap(dl.dataset.dl); return; }
      var ubah = e.target.closest('button[data-ubah]');
      if (ubah) { editExistingResult(ubah.dataset.ubah); return; }
      var lem = e.target.closest('button[data-lembar]');
      if (lem) {
        var x = getFilteredScored().find(function (q) { return q.id == lem.dataset.lembar; });
        if (x) exportLembarPdf([x], 'Lembar-' + String(x.nama).replace(/[^\w]+/g, '-') + '.pdf');
        return;
      }
      var foto = e.target.closest('button[data-foto]');
      if (foto) { viewProofPhoto(foto.dataset.foto); return; }
      var del = e.target.closest('button[data-del]');
      if (del) {
        if (!del.dataset.s) { del.dataset.s = '1'; del.textContent = 'Yakin?'; return; }
        var id = del.dataset.del;
        var hx = S.hasil.find(function (x) { return x.id == id; });
        if (hx) addAudit('Hapus hasil', hx.nama + ' (' + hx.mapel + ')');
        if (hx && hx.foto && global.SEApp && global.SEApp.token && API.hasServer() && navigator.onLine) {
          API.call(global.SEApp.token, 'ljkDeletePhoto', { fileId: hx.foto }).catch(function () {});
        }
        S.delHasil = S.delHasil || {};
        S.delHasil[String(id)] = nextTs();
        S.hasil = S.hasil.filter(function (x) { return x.id != id; });
        saveState();
        renderHasilView(c);
      }
    };
  }

  function editExistingResult(id) {
    var h = S.hasil.find(function (x) { return x.id == id; });
    if (!h) return;
    cur = { a: JSON.parse(JSON.stringify(h.a)), pk: h.pk || 'A', mapel: h.mapel, cm: E.MP.indexOf(h.mapel), man: true, edit: id };
    global.SEApp.go('ljk-scan').then(function () {
      document.getElementById('ljk-step').hidden = true;
      document.getElementById('ljk-tp').hidden = true;
      document.getElementById('ljk-cm').innerHTML = mapelOptions(h.mapel);
      document.getElementById('ljk-pk').value = cur.pk;
      document.getElementById('ljk-kl').value = h.kelas || '';
      document.getElementById('ljk-nm').value = h.nama;
      document.getElementById('ljk-ur').value = h.a.ur || 0;
      document.getElementById('ljk-tgl').value = h.tgl || '';
      setScanMode(true);
      document.getElementById('ljk-res').hidden = false;
      renderManualEntry();
      drawManualScore();
      UI.toast('Mengubah hasil: ' + h.nama);
    });
  }

  function viewProofPhoto(id) {
    var h = S.hasil.find(function (x) { return x.id == id; });
    var token = global.SEApp ? global.SEApp.token : null;
    if (!h || !h.foto || !token) return UI.toast('Foto bukti tersimpan di Drive saat terhubung server.', 'err');
    UI.busy(true, 'Memuat foto bukti dari Drive...');
    API.call(token, 'ljkGetPhoto', { fileId: h.foto }).then(function (r) {
      UI.busy(false);
      UI.modal({
        title: 'Foto Bukti LJK — ' + h.nama,
        body: '<img src="' + r.dataUrl + '" style="width:100%;border-radius:10px" alt="Foto LJK">',
        noFooter: true
      });
    }).catch(function (e) { UI.busy(false); UI.toast(e.message, 'err'); });
  }

  function openPushToSmartEduModal() {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) {
      return UI.toast('Masuk ke server SmartEdu terlebih dahulu untuk mengirim nilai ke Buku Nilai.', 'err');
    }
    var list = getFilteredScored();
    if (!list.length) return UI.toast('Belum ada hasil LJK untuk dikirim.', 'err');
    if (!smartClasses.length || !smartSubjects.length) {
      return pullFromCloud(true).then(function () { if (smartClasses.length) openPushToSmartEduModal(); });
    }
    var cols = [];
    for (var l = 1; l <= 4; l++) for (var t = 1; t <= 4; t++) cols.push('F' + l + '_' + t);
    for (var l2 = 1; l2 <= 4; l2++) cols.push('S' + l2);
    cols.push('SAS');

    var targetSub = S.fm !== 'all' ? S.fm : (list[0] && list[0].mapel) || S.cfg.mapel || '';
    var targetSubKey = E.normMapelKey(targetSub);
    var subDef = (smartSubjects.find(function (x) { return E.normMapelKey(x.name) === targetSubKey; }) || {}).id || '';
    var clsSample = (S.fmCls && S.fmCls !== 'all') ? S.fmCls : ((list[0] && list[0].kelas) || '');
    var clsKey = E.normClassKey(clsSample);
    var clsDef = (clsKey && (smartClasses.find(function (x) { return E.normClassKey(x.name) === clsKey; }) || {}).id) || '';

    var body = '<p class="hint">Nilai akhir dari tabel hasil LJK (' + list.length + ' data aktif) akan dicocokkan otomatis dengan siswa pada kelas & mata pelajaran SmartEdu.</p>' +
      '<label>Kelas Tujuan di SmartEdu</label><select id="push-cls">' + smartClasses.map(function (x) { return '<option value="' + x.id + '"' + (x.id === clsDef ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
      '<label>Mata Pelajaran Tujuan</label><select id="push-sub">' + smartSubjects.map(function (x) { return '<option value="' + x.id + '"' + (x.id === subDef ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
      '<label>Kolom Nilai Target</label><select id="push-col">' + cols.reverse().map(function (c) { return '<option value="' + c + '">' + c + (c === 'SAS' ? ' (Sumatif Akhir Semester)' : '') + '</option>'; }).join('') + '</select>';

    UI.modal({
      title: 'Kirim Nilai LJK ke Buku Nilai SmartEdu',
      body: body,
      okLabel: 'Kirim Nilai Sekarang',
      onOk: function () {
        var cid = document.getElementById('push-cls').value;
        var sid = document.getElementById('push-sub').value;
        var col = document.getElementById('push-col').value;
        var clsObj = smartClasses.find(function (x) { return x.id === cid; });
        var clsNorm = clsObj ? E.normClassKey(clsObj.name) : '';
        var filtered = list.filter(function (x) { return !x.kelas || E.normClassKey(x.kelas) === clsNorm; });
        if (!filtered.length) throw new Error('Tidak ada hasil LJK yang cocok dengan kelas ' + (clsObj ? clsObj.name : '') + '.');
        return API.call(token, 'ljkPushToGrades', {
          class_id: cid,
          subject_id: sid,
          grade_code: col,
          items: filtered.map(function (x) { return { nama: x.nama, nis: x.nis || '', kelas: x.kelas || '', nilai: x.fin }; })
        }).then(function (r) {
          ST.memInvalidate('grades');
          UI.toast('Berhasil mengirim ' + r.matched + ' nilai ke kolom ' + r.target_code + '!' + (r.unmatched.length ? ' (' + r.unmatched.length + ' tidak cocok)' : ''), 'ok');
        });
      }
    });
  }

  /* ---- Ekspor Rekap, Lembar Siswa, Katrol ---- */
  function stampLjkPdfPages(d, marginX, yOff) {
    if (!d) return;
    var np = d.getNumberOfPages();
    var ph = d.internal.pageSize.getHeight();
    for (var pIdx = 1; pIdx <= np; pIdx++) {
      d.setPage(pIdx);
      if (UI && UI.stampPdfFooter) {
        UI.stampPdfFooter(d, { margin: marginX || 12, y: ph - (yOff || 6), pageText: 'Hal. ' + pIdx + '/' + np });
      }
    }
  }
  function exportRekap(f) {
    var L = getFilteredScored();
    if (!L.length) return UI.toast('Belum ada hasil untuk diunduh.', 'err');
    var HD = ['No', 'Nama', 'Kelas', 'Mapel', 'PG benar', 'Kompleks', 'B/S-R/TR', 'Isian', 'Nilai awal', 'Nilai akhir', 'Ket.'];
    var R = L.map(function (x, i) { return [i + 1, x.nama, x.kelas, x.mapel + (x.pk === 'B' ? ' (B)' : ''), x.n.p, x.n.q, x.n.s, x.n.u, x.n.tot, x.fin, ketN(x.fin)]; });
    var ju = 'Rekap Hasil Koreksi LJK ' + (S.fm === 'all' ? 'Semua Mapel' : S.fm) + ' - ' + S.cfg.sem + ' ' + S.cfg.tp;
    var ke = 'Kelas: ' + (S.cfg.kelas || '-') + '   Tanggal ujian: ' + tgR(L);
    var fn = 'Rekap-' + (S.fm === 'all' ? 'Semua' : S.fm).replace(/[^\w]+/g, '-') + '-' + String(S.cfg.tp).replace('/', '-') + '.' + f;
    var sz = E.KT[S.kertas] || E.KT.A4, ls = (S.ori || 'landscape') === 'landscape', pw = ls ? sz[1] : sz[0], ph = ls ? sz[0] : sz[1], m = 15;

    if (f === 'csv') {
      var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
      return downloadBlob(fn, '\ufeff' + [HD].concat(R).map(function (r) { return r.map(q).join(','); }).join('\r\n'));
    }
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportRekap(f); });
      var wb = global.XLSX.utils.book_new();
      var aoa = [[kopLines()[0]], [kopLines()[1]], [kopLines()[2]], [ju], [ke], [], HD].concat(R).concat([[], ['', 'Mengetahui, Kepala Sekolah', '', '', '', '', 'Guru Mata Pelajaran'], [], [], ['', S.cfg.kepsek, '', '', '', '', S.cfg.guru], ['', 'NIP. ' + S.cfg.nipK, '', '', '', '', 'NIP. ' + S.cfg.nipG], [], [E.PW]]);
      var ws = global.XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = [5, 28, 8, 18, 10, 12, 10, 8, 9, 9, 10].map(function (w) { return { wch: w }; });
      global.XLSX.utils.book_append_sheet(wb, ws, 'Rekap');
      return downloadBlob(fn, global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    if (f === 'pdf') {
      if (!isJsPdfReady()) return ensureLjkLibs(['jspdf'], isJsPdfReady, 'PDF', function () { return exportRekap(f); });
      var d = new global.jspdf.jsPDF({ orientation: ls ? 'l' : 'p', unit: 'mm', format: sz });
      var y = 14; d.setFont('helvetica', 'bold');
      kopLines().forEach(function (t, i) { d.setFontSize(i < 2 ? 11 : 13); d.text(t, pw / 2, y, { align: 'center' }); y += i < 2 ? 5 : 6; });
      d.setLineWidth(0.8); d.line(m, y, pw - m, y); d.setLineWidth(0.2); d.line(m, y + 1.2, pw - m, y + 1.2); y += 8;
      d.setFont('helvetica', 'normal'); d.setFontSize(11); d.text(ju, pw / 2, y, { align: 'center' }); y += 5.5;
      d.setFontSize(9); d.text(ke, pw / 2, y, { align: 'center' });
      d.autoTable({ head: [HD], body: R, startY: y + 4, margin: { left: m, right: m, bottom: m + 8 }, styles: { fontSize: 9 }, headStyles: { fillColor: [15, 23, 42] } });
      var yy = d.lastAutoTable.finalY + 10;
      if (yy > ph - m - 45) { d.addPage(); yy = m + 5; }
      d.setFontSize(10);
      var ksX = pw * 0.36, grX = pw * 0.80;
      d.text('Mengetahui, Kepala Sekolah', ksX, yy, { align: 'center' });
      d.text('Guru Mata Pelajaran', grX, yy, { align: 'center' });
      d.text(S.cfg.kepsek || '', ksX, yy + 26, { align: 'center' });
      d.text(S.cfg.guru || '', grX, yy + 26, { align: 'center' });
      d.text('NIP. ' + (S.cfg.nipK || ''), ksX, yy + 31, { align: 'center' });
      d.text('NIP. ' + (S.cfg.nipG || ''), grX, yy + 31, { align: 'center' });
      stampLjkPdfPages(d, m, 7);
      return downloadBlob(fn, d.output('arraybuffer'));
    }
    if (!global.JSZip) return ensureLjkLibs(['jszip'], function () { return !!global.JSZip; }, 'Word', function () { return exportRekap(f); });
    var xEsc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    var cen = '<w:jc w:val="center"/>', tw = function (v) { return Math.round(v * 56.693); };
    var pXml = function (t, o, b) { return '<w:p><w:pPr>' + (o || '') + '</w:pPr><w:r>' + (b ? '<w:rPr><w:b/></w:rPr>' : '') + '<w:t xml:space="preserve">' + xEsc(t) + '</w:t></w:r></w:p>'; };
    var trXml = function (arr) { return '<w:tr>' + arr.map(function (t) { return '<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>' + pXml(t) + '</w:tc>'; }).join('') + '</w:tr>'; };
    var bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (b) { return '<w:' + b + ' w:val="single" w:sz="4" w:color="888888"/>'; }).join('');
    var tb = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + bd + '</w:tblBorders></w:tblPr>' + trXml(HD) + R.map(trXml).join('') + '</w:tbl>';
    var sgRow = function (c1, c2) {
      return '<w:tr>' +
        '<w:tc><w:tcPr><w:tcW w:w="900" w:type="pct"/></w:tcPr>' + pXml(' ') + '</w:tc>' +
        '<w:tc><w:tcPr><w:tcW w:w="2200" w:type="pct"/></w:tcPr>' + pXml(c1) + '</w:tc>' +
        '<w:tc><w:tcPr><w:tcW w:w="1900" w:type="pct"/></w:tcPr>' + pXml(c2) + '</w:tc>' +
        '</w:tr>';
    };
    var sg = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/></w:tblPr>' + sgRow('Mengetahui, Kepala Sekolah', 'Guru Mata Pelajaran') + sgRow('', '') + sgRow('', '') + sgRow(S.cfg.kepsek, S.cfg.guru) + sgRow('NIP. ' + S.cfg.nipK, 'NIP. ' + S.cfg.nipG) + '</w:tbl>';
    var k = kopLines(), line = '<w:pBdr><w:bottom w:val="thick" w:sz="12" w:space="1" w:color="000000"/></w:pBdr>' + cen;
    var fLeft = (UI && UI.getCredit) ? UI.getCredit() : E.PW;
    var fRight = (UI && UI.printStamp) ? UI.printStamp() : '';
    var ftDocx = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/></w:tblPr><w:tr>' +
      '<w:tc><w:tcPr><w:tcW w:w="3000" w:type="pct"/></w:tcPr>' + pXml(fLeft, '') + '</w:tc>' +
      '<w:tc><w:tcPr><w:tcW w:w="2000" w:type="pct"/></w:tcPr>' + pXml(fRight, '<w:jc w:val="right"/>') + '</w:tc>' +
      '</w:tr></w:tbl>';
    var bo = pXml(k[0], cen, 1) + pXml(k[1], cen, 1) + pXml(k[2], line, 1) + pXml(ju, cen) + pXml(ke, cen) + tb + pXml('') + sg + pXml('') + ftDocx +
      '<w:sectPr><w:pgSz w:w="' + tw(pw) + '" w:h="' + tw(ph) + '"' + (ls ? ' w:orient="landscape"' : '') + '/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850"/></w:sectPr>';
    var hdr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', z = new global.JSZip();
    z.file('[Content_Types].xml', hdr + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', hdr + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/document.xml', hdr + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + bo + '</w:body></w:document>');
    return z.generateAsync({ type: 'blob' }).then(function (blob) { return downloadBlob(fn, blob); });
  }

  function exportLembarPdf(L, nama) {
    if (!L.length) return UI.toast('Belum ada hasil.', 'err');
    if (!isJsPdfReady()) return ensureLjkLibs(['jspdf'], isJsPdfReady, 'PDF', function () { return exportLembarPdf(L, nama); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz });
    L.forEach(function (x, idx) {
      if (idx) d.addPage();
      var k = E.KP(S, x.mapel, x.pk, x.kelas), a = x.a, n = x.n, pw = sz[0], ph = sz[1], m = 18, y = 14;
      d.setFont('helvetica', 'bold');
      kopLines().forEach(function (t, i) { d.setFontSize(i < 2 ? 11 : 13); d.text(t, pw / 2, y, { align: 'center' }); y += i < 2 ? 5 : 6; });
      d.setLineWidth(0.8); d.line(m, y, pw - m, y); y += 9;
      d.setFontSize(12); d.text('LEMBAR HASIL KOREKSI LJK', pw / 2, y, { align: 'center' }); y += 7;
      d.setFont('helvetica', 'normal'); d.setFontSize(10);
      [['Nama', x.nama], ['Kelas', x.kelas || '-'], ['Mata pelajaran', x.mapel + (x.pk === 'B' ? ' (Paket B)' : '')], ['Tanggal ujian', x.tgl ? fmtT(x.tgl) : (S.cfg.tgl || '-')], ['Penilaian', S.cfg.sem + ' ' + S.cfg.tp]].forEach(function (r) {
        d.text(r[0], m, y); d.text(': ' + r[1], m + 38, y); y += 5.5;
      });
      y += 3; d.setFont('helvetica', 'bold'); d.setFontSize(26); d.text(String(x.fin), m, y + 8);
      d.setFontSize(11); d.text(ketN(x.fin) + ' (KKM ' + S.cfg.kkm + ')' + (x.fin !== n.tot ? '   Nilai awal ' + n.tot : ''), m + 38, y + 8);
      d.setFont('helvetica', 'normal'); y += 14;
      d.autoTable({
        head: [['Bagian', 'Benar', 'Jumlah']],
        body: [['Pilihan ganda', n.p, k.nPG], ['PG kompleks', n.q, k.nKK], ['Benar-salah', n.s, n.nb], ['Isian/uraian', n.u, n.um]],
        startY: y, margin: { left: m, right: m }, styles: { fontSize: 9 }, headStyles: { fillColor: [15, 23, 42] }
      });
      y = d.lastAutoTable.finalY + 8;
      var w = [];
      for (var i2 = 0; i2 < k.nPG; i2++) if (k.pg[i2] && a.pg[i2] !== k.pg[i2]) w.push([i2 + 1, a.pg[i2] === '*' ? 'ganda' : (a.pg[i2] || 'kosong'), k.pg[i2]]);
      d.setFont('helvetica', 'bold'); d.setFontSize(10); d.text('Butir PG yang perlu diperbaiki', m, y); d.setFont('helvetica', 'normal'); y += 3;
      if (w.length) d.autoTable({ head: [['No', 'Jawaban siswa', 'Kunci']], body: w, startY: y, margin: { left: m, right: m }, styles: { fontSize: 9 }, headStyles: { fillColor: [71, 85, 105] } });
      else d.text('Semua butir PG benar.', m, y + 5);
      y = (w.length ? d.lastAutoTable.finalY : y + 5) + 14;
      if (y > ph - 45) { d.addPage(); y = m; }
      var cx = pw - m - 40;
      d.text('Guru Mata Pelajaran', cx, y, { align: 'center' });
      d.text(S.cfg.guru || '', cx, y + 22, { align: 'center' });
      d.text('NIP. ' + (S.cfg.nipG || ''), cx, y + 27, { align: 'center' });
    });
    stampLjkPdfPages(d, 18, 7);
    return downloadBlob(nama, d.output('arraybuffer'));
  }

  function exportKatrol(f) {
    var m = S.fm, sk = S.kk || '';
    if (m === 'all') return UI.toast('Pilih satu mata pelajaran.', 'err');
    var c = (S.kat && S.kat[m + '|' + sk]) || null;
    var rows = E.katHitung(S, S.hasil.filter(function (h) {
      return h.mapel === m && (!sk || (h.kelas || '') === sk) && (!S.fmJen || S.fmJen === 'all' || E.gradeFromClass(h.kelas) === S.fmJen);
    }).map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk, h.kelas)) });
    }), c);
    if (!rows.length) return UI.toast('Belum ada hasil.', 'err');
    var HDK = ['No', 'Nama', 'Kelas', 'Nilai awal', 'Nilai akhir', 'Selisih', 'Ket.'];
    var body = rows.map(function (x, i) {
      var diff = Math.round((x.fin - x.n.tot) * 10) / 10;
      return [i + 1, x.nama, x.kelas || '-', fm1(x.n.tot), fm1(x.fin), (diff >= 0 ? '+' : '') + fm1(diff), ketN(x.fin)];
    });
    var nm = 'Nilai-Katrol-' + m.replace(/[^\w]+/g, '-');
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportKatrol(f); });
      var wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([[S.cfg.sekolah], ['Daftar Nilai Katrol - ' + m], [], HDK].concat(body)), 'Nilai Katrol');
      return downloadBlob(nm + '.xlsx', global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    if (!isJsPdfReady()) return ensureLjkLibs(['jspdf'], isJsPdfReady, 'PDF', function () { return exportKatrol(f); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz });
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text('DAFTAR NILAI SETELAH KATROL — ' + m.toUpperCase(), sz[0] / 2, 16, { align: 'center' });
    d.autoTable({ head: [HDK], body: body, startY: 22, margin: { left: 15, right: 15, bottom: 15 }, styles: { fontSize: 9 }, headStyles: { fillColor: [15, 23, 42] } });
    stampLjkPdfPages(d, 15, 7);
    return downloadBlob(nm + '.pdf', d.output('arraybuffer'));
  }

  /* ==================================================================
     TAB 4: ANALISIS & PROGRAM REMEDIAL (`ljk-ana`)
     ================================================================== */
  var activeAnaTab = 'ident';

  function buildLjkKmModel(A) {
    var mKey = A.m + '|' + (S.amJen || '') + '|' + (S.ak || '');
    S.anaMeta = S.anaMeta || {};
    var meta = S.anaMeta[mKey] || {};
    var kkm = Number(A.kkm !== undefined ? A.kkm : (S.cfg.kkm || 75));
    var pengMin = Number(A.peng !== undefined ? A.peng : PENG());
    var boot = global.SmartEduModule && global.SmartEduModule.state && global.SmartEduModule.state.boot;
    var sch = (boot && boot.school) || {};
    var rawCls = S.ak || (S.amJen ? ('Kelas ' + S.amJen) : ((A.kl && A.kl.length === 1) ? A.kl[0] : (A.kl && A.kl.length ? A.kl.join(', ') : (S.cfg.kelas || 'Semua Kelas'))));
    var defaultClsFase = rawCls ? (rawCls.indexOf('Fase') >= 0 ? rawCls : (rawCls + ' / Fase D')) : 'Fase D';
    var defaultJenis = String(S.tplJudul || '').trim() || ('Asesmen Sumatif (' + (S.cfg.sem || 'Ganjil') + ')');
    var firstTgl = '';
    if (A.L && A.L.length) {
      var dates = A.L.map(function (x) { return x.tgl; }).filter(Boolean).sort();
      firstTgl = dates[0] || '';
    }
    var tglRaw = meta.tglIso || firstTgl || S.cfg.tgl || '';
    var KM = global.SEAnalisisKM;
    var tglIso = KM ? KM.dateToIso(tglRaw) : tglRaw;
    var tglDisp = KM ? KM.formatDateId(tglIso) : tglIso;
    var mtx = A.matrix || { keys: [], rows: [] };
    var remRows = (mtx.rows || []).filter(function (r) { return r.nilaiAwal < kkm; })
      .sort(function (a, b) { return a.nilaiAwal - b.nilaiAwal; })
      .map(function (r) {
        var rm = r.rem || {};
        return {
          id: r.id, nama: r.nama, kelas: r.kelas, nilaiAwal: r.nilaiAwal,
          tpBelumDikuasai: (rm.tp !== undefined && rm.tp !== '') ? rm.tp : (r.autoTp || '-'),
          bentuk: rm.bentuk || '',
          nilaiRemedial: (rm.nilai !== undefined) ? rm.nilai : '',
          nilaiAkhir: r.nilaiAkhir,
          status: r.nilaiAkhir >= kkm ? 'TUNTAS' : 'BELUM TUNTAS',
          tanggal: rm.tgl || ''
        };
      });
    var enrRows = (mtx.rows || []).filter(function (r) { return r.nilaiAwal >= pengMin; })
      .sort(function (a, b) { return b.nilaiAwal - a.nilaiAwal; })
      .map(function (r) {
        var pn = r.pen || {};
        return {
          id: r.id, nama: r.nama, kelas: r.kelas, nilai: r.nilaiAwal,
          kegiatan: pn.kegiatan || '', produk: pn.produk || '', catatan: pn.catatan || '', tanggal: pn.tgl || ''
        };
      });
    return {
      mKey: mKey,
      ident: {
        sekolah: S.cfg.sekolah || sch.school_name || 'SMPN 1 GONDANG',
        mapel: meta.mapel || A.m || S.cfg.mapel,
        kelasFase: meta.kelasFase || defaultClsFase,
        semTp: meta.semTp || ((S.cfg.sem || 'Ganjil') + ' / ' + (S.cfg.tp || '2026/2027')),
        jenisAsesmen: meta.jenisAsesmen || defaultJenis,
        tglIso: tglIso,
        tglDisplay: tglDisp,
        kota: meta.kota || sch.city || '',
        guru: S.cfg.guru || (boot && boot.name) || '-',
        nipGuru: S.cfg.nipG || (boot && boot.nip) || '-',
        kepsek: S.cfg.kepsek || sch.headmaster_name || '-',
        nipKepsek: S.cfg.nipK || sch.headmaster_nip || '-',
        kktp: kkm,
        pengayaanMin: pengMin,
        remCapKkm: S.remCap !== false
      },
      summary: {
        pgCount: (mtx.keys || []).length,
        studentCount: A.L.length,
        mean: A.st ? A.st.m : 0,
        max: A.st ? A.st.mx : 0,
        min: A.st ? A.st.mn : 0,
        tuntas: A.tun || 0,
        remedial: remRows.length,
        pengayaan: enrRows.length,
        classicalPct: A.L.length ? ((A.tun || 0) / A.L.length * 100) : 0
      },
      keys: (mtx.keys || []).map(function (q) {
        return { no: q.no, key: q.kc, rightCount: q.B, wrongCount: q.S, p: q.p, pCat: q.kat, pct: q.pct, recKm: q.recKm };
      }),
      rows: (mtx.rows || []).map(function (r) {
        return {
          id: r.id, nama: r.nama, kelas: r.kelas, pgAns: r.pgAns, pgOk: r.pgOk,
          benar: r.pgBenar, salah: r.pgSalah, nilaiAwal: r.nilaiAwal, nilaiAkhir: r.nilaiAkhir,
          statusKktp: r.statusKktp, tindakLanjut: r.tindakLanjut
        };
      }),
      remedialRows: remRows,
      enrichmentRows: enrRows
    };
  }

  function renderAnalisisView(c) {
    var mp = S.am || S.cfg.mapel, jf = S.amJen || '';
    var klMap = {};
    S.hasil.filter(function (h) { return h.mapel === mp && (!jf || E.gradeFromClass(h.kelas) === jf); }).forEach(function (h) { klMap[h.kelas || '-'] = 1; });
    var kl = Object.keys(klMap).sort();
    if (S.ak && kl.indexOf(S.ak) < 0) S.ak = '';
    var A = E.hitungAnalisis(S);

    var headerHtml = UI.pageHead('Analisis Hasil Belajar & Butir Soal', 'Format Kurikulum Merdeka 2026 (Identitas, Analisis PG & Ketuntasan, Program Remedial/Pengayaan, plus Psikometri DP, KR-20 & TP).') +
      '<div class="card"><div class="grid3">' +
      '<div><label>Mata pelajaran</label><select id="ljk-am">' + mapelOptions(mp) + '</select></div>' +
      '<div><label>Jenjang Kelas</label><select id="ljk-aj">' + jenOptions(jf, 'Semua Jenjang') + '</select></div>' +
      '<div><label>Kelas</label><select id="ljk-ak"><option value="">Semua kelas</option>' + kl.map(function (cl) { return '<option' + (S.ak === cl ? ' selected' : '') + '>' + esc(cl) + '</option>'; }).join('') + '</select></div>' +
      '</div>';

    if (!A.L.length) {
      c.innerHTML = headerHtml + '<p class="hint" style="margin-top:10px">Belum ada hasil koreksi untuk pilihan ini.</p></div>';
      c.querySelector('#ljk-am').onchange = function (e) { S.am = e.target.value; S.ak = ''; saveState(); renderAnalisisView(c); };
      c.querySelector('#ljk-aj').onchange = function (e) { S.amJen = e.target.value; S.ak = ''; saveState(); renderAnalisisView(c); };
      c.querySelector('#ljk-ak').onchange = function (e) { S.ak = e.target.value; saveState(); renderAnalisisView(c); };
      return;
    }

    var kkm = Number(S.cfg.kkm || 75);
    var tpSec = A.tpa.length ? '<div class="card"><h3>Capaian Tujuan Pembelajaran (TP)</h3>' + A.tpa.map(function (t) {
      var st = t.pct >= 75 ? 'Tercapai' : (t.pct >= 60 ? 'Perlu penguatan' : 'Belum tercapai');
      return '<div class="ljk-q"><b style="width:52px;text-align:left">' + esc(t.kode) + '</b>' + barHtml(t.pct, t.pct < 60 ? 'var(--bad)' : '') + '<span style="width:44px;text-align:right">' + f2(t.pct, 0) + '%</span></div><div class="hint" style="margin:-2px 0 6px 58px">' + esc(t.teks || '-') + ' · ' + st + '</div>';
    }).join('') + '</div>' : '';

    var pgTable = A.pg.length ? '<div class="tw"><table class="tb"><thead><tr><th>No</th><th>Kunci</th><th>p</th><th>Kesukaran</th><th>DP</th><th>Daya Pembeda</th><th>A%</th><th>B%</th><th>C%</th><th>D%</th><th>Kosong%</th><th>Catatan Psikometri</th></tr></thead><tbody>' +
      A.pg.map(function (q) {
        return '<tr><td>' + q.no + '</td><td><b>' + q.kc + '</b></td><td>' + f2(q.p) + '</td><td' + (q.kat === 'Sukar' ? ' style="color:var(--bad)"' : '') + '>' + q.kat + '</td><td>' + f2(q.dp) + '</td><td' + ((q.dk === 'Jelek' || q.dk === 'Negatif') ? ' style="color:var(--bad)"' : '') + '>' + q.dk + '</td>' +
          q.dist.map(function (x, j) { return '<td>' + ('ABCD'[j] === q.kc ? '<b>' + f2(x, 0) + '</b>' : f2(x, 0)) + '</td>'; }).join('') +
          '<td>' + f2(q.kos, 0) + '</td><td>' + esc(q.rc) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="hint">Belum ada kunci PG atau peserta untuk dianalisis.</p>';

    var psikoHtml =
      '<div class="kpi-grid">' + [
        ['Median', f2(A.st.med, 1)], ['Simpangan Baku', f2(A.st.sd, 1)], ['Reliabilitas KR-20', A.kr === null ? '-' : f2(A.kr)]
      ].map(function (r) {
        return '<div class="sc"><div class="ic" style="background:#4f46e5">' + UI.ico('chart-column', 17) + '</div><div><b>' + r[1] + '</b><span>' + r[0] + '</span></div></div>';
      }).join('') + '</div>' +
      '<div class="card"><h3>Distribusi Nilai</h3>' + A.bn.map(function (b) {
        return '<div class="ljk-q"><b style="width:56px;text-align:left">' + b[0] + '</b>' + barHtml(b[1] / A.L.length * 100) + '<span style="width:28px;text-align:right">' + b[1] + '</span></div>';
      }).join('') + '</div>' +
      tpSec +
      '<div class="card"><h3>Analisis Psikometri Lengkap (Paket ' + esc(A.activePk || 'A') + ', n=' + A.n + ')</h3>' + pgTable + '</div>' +
      '<div class="card"><h3>Rekomendasi Tindak Lanjut</h3><ul style="padding-left:18px;margin:0">' + A.rek.map(function (t) { return '<li style="margin-bottom:6px">' + esc(t) + '</li>'; }).join('') + '</ul></div>';

    var model = buildLjkKmModel(A);
    c.innerHTML = headerHtml +
      '<div class="row-wrap" style="margin-top:10px">' +
      '<button class="btn btn-p" type="button" id="ljk-ana-pdf">Cetak / Simpan PDF (Format 4 Bagian)</button>' +
      '<button class="btn" type="button" id="ljk-ana-xlsx">Unduh Workbook Excel (.xlsx 4 Sheet)</button>' +
      '</div></div><div id="ljk-km-host"></div>';

    c.querySelector('#ljk-am').onchange = function (e) { S.am = e.target.value; S.ak = ''; saveState(); renderAnalisisView(c); };
    c.querySelector('#ljk-aj').onchange = function (e) { S.amJen = e.target.value; S.ak = ''; saveState(); renderAnalisisView(c); };
    c.querySelector('#ljk-ak').onchange = function (e) { S.ak = e.target.value; saveState(); renderAnalisisView(c); };
    c.querySelector('#ljk-ana-pdf').onclick = function () { exportAnalisis('pdf'); };
    c.querySelector('#ljk-ana-xlsx').onclick = function () { exportAnalisis('xlsx'); };

    if (global.SEAnalisisKM) {
      global.SEAnalisisKM.renderTabs(c.querySelector('#ljk-km-host'), model, {
        activeTab: activeAnaTab,
        extraTabs: [{ id: 'psiko', label: '5. Psikometri DP, KR-20 & TP', html: psikoHtml }],
        onTabChange: function (t) { activeAnaTab = t; renderAnalisisView(c); },
        onIdentityChange: function (k, v) {
          S.anaMeta = S.anaMeta || {};
          S.anaMeta[model.mKey] = S.anaMeta[model.mKey] || {};
          if (k === 'sekolah') S.cfg.sekolah = v;
          else if (k === 'guru') S.cfg.guru = v;
          else if (k === 'nipGuru') S.cfg.nipG = v;
          else if (k === 'kepsek') S.cfg.kepsek = v;
          else if (k === 'nipKepsek') S.cfg.nipK = v;
          else if (k === 'kktp') S.cfg.kkm = Math.max(0, Math.min(100, Number(v) || 75));
          else if (k === 'pengayaanMin') S.pen = Math.max(50, Math.min(100, Number(v) || 90));
          else S.anaMeta[model.mKey][k] = v;
          saveState();
          renderAnalisisView(c);
        },
        onCapChange: function (checked) { S.remCap = checked; saveState(); renderAnalisisView(c); },
        onRemedialEdit: function (id, field, val) {
          var h = S.hasil.find(function (x) { return String(x.id) === String(id); });
          if (!h) return;
          h.rem = h.rem || {};
          h.rem[field] = val;
          h.updatedAt = nextTs();
          saveState();
          renderAnalisisView(c);
        },
        onEnrichmentEdit: function (id, field, val) {
          var h = S.hasil.find(function (x) { return String(x.id) === String(id); });
          if (!h) return;
          h.pen = h.pen || {};
          h.pen[field] = val;
          h.updatedAt = nextTs();
          saveState();
          renderAnalisisView(c);
        }
      });
    }
  }

  function exportAnalisis(f) {
    var A = E.hitungAnalisis(S);
    if (!A.L.length) return UI.toast('Belum ada hasil.', 'err');
    var model = buildLjkKmModel(A);
    var KM = global.SEAnalisisKM;
    if (!KM) return UI.toast('Modul format analisis belum termuat.', 'err');
    var cleanName = A.m.replace(/[^\w]+/g, '-');
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportAnalisis(f); });
      var wb = KM.buildWorkbook(model);
      return downloadBlob('Analisis-Remedial-' + cleanName + '.xlsx', global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    var SM = global.SmartEduModule;
    if (SM && SM.printHtml) {
      var bootSch = (SM.state && SM.state.boot && SM.state.boot.school) || {};
      var kopHtml = SM.kop ? SM.kop(Object.assign({}, bootSch, { school_name: model.ident.sekolah, city: model.ident.kota || bootSch.city })) : '';
      return SM.printHtml(KM.buildPrintHtml(model, { kopHtml: kopHtml }), true, 'Analisis-Remedial-' + cleanName);
    }
    if (!isJsPdfReady()) return ensureLjkLibs(['jspdf'], isJsPdfReady, 'PDF', function () { return exportAnalisis(f); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'l', unit: 'mm', format: [sz[0], sz[1]] });
    var jd = 'Analisis Hasil Belajar & Butir Soal ' + model.ident.mapel + ' - ' + model.ident.semTp;
    d.setFont('helvetica', 'bold'); d.setFontSize(11); d.text(jd, sz[1] / 2, 14, { align: 'center' });
    d.autoTable({ head: [['No', 'Nama', 'Benar', 'Salah', 'Nilai', 'Status KKTP', 'Tindak Lanjut']], body: model.rows.map(function (r, i) { return [i + 1, r.nama, r.benar, r.salah, fm1(r.nilaiAwal), r.statusKktp, r.tindakLanjut]; }), startY: 20, margin: { left: 12, right: 12, bottom: 14 }, styles: { fontSize: 8 } });
    stampLjkPdfPages(d, 12, 6);
    return downloadBlob('Analisis-Remedial-' + cleanName + '.pdf', d.output('arraybuffer'));
  }

  function exportRemedialProgram(f) {
    return exportAnalisis(f);
  }

  /* ==================================================================
     TAB 5: PENGATURAN LJK, CETAK TEMPLATE, BACKUP & TUR (`ljk-atur`)
     ================================================================== */
  function buildLjkPdfDoc(opts) {
    opts = opts || {};
    var jen = opts.jen !== undefined ? opts.jen : (S.tplJen || '');
    var mpRaw = opts.mapel !== undefined ? opts.mapel : (S.tplMapel || '');
    var mp = mpRaw === '__custom__' ? String(S.tplMapelCustom || '').trim() : mpRaw;
    var mpIdx = E.MP.indexOf(mp);
    var jdl = String(opts.judul !== undefined ? opts.judul : (S.tplJudul || '')).trim() || ('ASESMEN SUMATIF AKHIR SEMESTER ' + String(S.cfg.sem || '').toUpperCase());
    var sz = E.KT[S.kertas] || E.KT.A4, w0 = sz[0], h0 = sz[1], mg = 6;
    var u = Math.min((w0 - 2 * mg) / E.W, (h0 - 2 * mg) / E.H), ox = (w0 - E.W * u) / 2, oy = (h0 - E.H * u) / 2;
    var d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz }), gr = S.lw === 'abu';
    var cB = gr ? [175, 175, 175] : [0, 160, 230], cT = gr ? [60, 60, 60] : [0, 115, 175], cK = [40, 40, 40];
    var X = function (v) { return ox + v * u; }, Y = function (v) { return oy + v * u; }, pt = function (px) { return px * u * 72 / 25.4; };
    var ln = function (a, b, c, e, w) { d.setLineWidth((w || 1.4) * u); d.line(X(a), Y(b), X(c), Y(e)); };
    var rc = function (x, y, w, h, f) { d.setLineWidth(1.4 * u); d.rect(X(x), Y(y), w * u, h * u, f ? 'F' : 'S'); };
    var tx = function (t, x, y, s, o, b) { d.setFont('helvetica', b ? 'bold' : 'normal'); d.setFontSize(pt(s)); d.text(String(t), X(x), Y(y), o || {}); };
    var ci = function (x, y, r, f) { d.setLineWidth(1.3 * u); d.circle(X(x), Y(y), r * u, f ? 'FD' : 'S'); };
    var judul = function (t, cx, y) { d.setTextColor.apply(d, cT); tx(t, cx, y, 14, { align: 'center' }, 1); };

    d.setDrawColor.apply(d, cK);
    [[0, 0, 1, 1], [E.W, 0, -1, 1], [0, E.H, 1, -1], [E.W, E.H, -1, -1]].forEach(function (c) {
      ln(c[0], c[1], c[0] + 26 * c[2], c[1], 2.4);
      ln(c[0], c[1], c[0], c[1] + 26 * c[3], 2.4);
    });
    d.setDrawColor.apply(d, cB); d.setFillColor.apply(d, cB); rc(62, 55, 1008, 27, 1);
    rc(62, 83, 538, 114); ln(150, 83, 150, 197);
    d.setTextColor.apply(d, cT);
    [['PEMERINTAH KABUPATEN MOJOKERTO', 101, 16], ['DINAS PENDIDIKAN', 121, 16], [String(S.cfg.sekolah).toUpperCase(), 142, 17], [jdl.toUpperCase(), 168, jdl.length > 36 ? 14 : 18], ['TAHUN PELAJARAN ' + S.cfg.tp, 189, 16]].forEach(function (r) {
      tx(r[0], 375, r[1], r[2], { align: 'center' }, 1);
    });
    var rom = jen === '7' ? 'VII' : (jen === '8' ? 'VIII' : (jen === '9' ? 'IX' : ''));
    var banner = 'LEMBAR JAWABAN' + (rom ? ' · KELAS ' + rom : '') + (mp ? ' · ' + String(mp).toUpperCase() : '');
    var bSz = banner.length > 42 ? 12.5 : (banner.length > 28 ? 15 : 20);
    d.setDrawColor.apply(d, cB); rc(62, 203, 538, 28, 1); d.setTextColor(255, 255, 255); tx(banner, 331, banner.length > 28 ? 222 : 224, bSz, { align: 'center' }, 1);
    rc(62, 237, 538, 94); d.setTextColor.apply(d, cT); tx('CONTOH CARA MENGHITAMKAN', 331, 256, 14, { align: 'center' });
    d.setDrawColor.apply(d, cB);
    var bx = function (x, y, w, h, t) { rc(x, y, w, h); judul(t, x + w / 2, y + 18); ln(x, y + 25, x + w, y + 25); };
    bx(62, 337, 188, 323, 'NOMOR PESERTA'); E.NX.forEach(function (x) { rc(x - 13, 366, 26, 24); });
    bx(257, 337, 403, 108, 'NAMA PESERTA'); bx(257, 456, 403, 92, ''); ln(458, 456, 458, 548); judul('KELAS', 357, 473); judul('TANDA TANGAN', 559, 473); bx(257, 557, 403, 103, 'NAMA SEKOLAH');
    if (rom) { d.setTextColor(120, 120, 120); tx('Kelas ' + rom + ' - ......', 357, 520, 15, { align: 'center' }); }
    bx(667, 337, 160, 323, 'TANGGAL UJIAN'); E.TX.forEach(function (x) { rc(x - 13, 366, 26, 24); }); bx(835, 337, 235, 323, 'MATA PELAJARAN');
    d.setTextColor.apply(d, cT); E.MP.forEach(function (m, i) { tx(m.toUpperCase(), 878, 380 + i * 24.1 + 5, 15, {}, mpIdx === i ? 1 : 0); });
    rc(62, 667, 1008, 328); ln(62, 700, 1070, 700); judul('JAWABAN', 410, 692);
    tx('I.', 70, 734, 20, {}, 1); tx('II.', 540, 734, 20, {}, 1); tx('III.', 722, 734, 20, {}, 1);
    E.BSTD.forEach(function (b) {
      d.setDrawColor.apply(d, cB); d.setTextColor.apply(d, cB);
      var lbl = b.t === 'pg' ? 'ABCD'[b.i] : (b.t === 'kk' ? String(b.i + 1) : ((b.t === 'no' || b.t === 'tg') ? String(b.i) : ''));
      if (b.t === 'mp' && mpIdx >= 0 && b.i === mpIdx) {
        d.setDrawColor.apply(d, cK); d.setFillColor.apply(d, cK);
        ci(b.x, b.y, 9.5, 1);
        d.setFillColor.apply(d, cB);
      } else if (b.t === 'kk') rc(b.x - 10.5, b.y - 10.5, 21, 21);
      else if (b.t === 'bs') rc(b.x - 9, b.y - 9, 18, 18);
      else ci(b.x, b.y, 9.5);
      if (lbl) tx(lbl, b.x, b.y + 4, 11, { align: 'center' });
      if ((b.t === 'pg' || b.t === 'kk') && b.i === 0) { d.setTextColor.apply(d, cT); tx(b.n + 1, b.x - 18, b.y + 4, 11, { align: 'right' }); }
    });
    d.setTextColor.apply(d, cT);
    E.BX.forEach(function (c, n) {
      var y0 = n < 3 ? 719 : 868;
      tx('B/R', c[0], y0, 11, { align: 'center' });
      tx('S/TR', c[1], y0, 11, { align: 'center' });
      tx(n + 1, c[0] - 26, y0 + 19, 11, { align: 'center' });
    });
    d.setDrawColor.apply(d, cB);
    for (var i = 0; i < 16; i++) ln(62, 1029 + i * 33.6, 1070, 1029 + i * 33.6, 1);
    d.setTextColor.apply(d, cT); tx('IV.', 66, 1022, 20, {}, 1);
    var ftInfo = '';
    if (mp) {
      var kInf = E.KP(S, mp, 'A', jen);
      ftInfo = 'Template LJK [' + mp + ' · ' + jenLabel(jen) + ': ' + kInf.nPG + ' PG, ' + kInf.nKK + ' Kmp, ' + kInf.nBS + ' B/S, ' + E.nI(kInf) + ' Isian]';
    }
    var fyLjk = (h0 - 4.5 - oy) / u;
    d.setTextColor(105, 112, 125);
    tx((UI && UI.getCredit) ? UI.getCredit() : E.PW, 62, fyLjk, 7.2, { align: 'left' });
    if (ftInfo) tx(ftInfo, E.W / 2, fyLjk, 6.8, { align: 'center' });
    if (UI && UI.printStamp) tx(UI.printStamp(), 1070, fyLjk, 7.2, { align: 'right' });
    var slug = function (s) { return String(s || '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, ''); };
    var fnParts = ['Template-LJK'];
    if (mp) fnParts.push(slug(mp));
    if (jen) fnParts.push('Kelas-' + jen);
    fnParts.push(S.kertas || 'A4');
    if (gr) fnParts.push('abu');
    return { doc: d, fileName: fnParts.join('-') + '.pdf' };
  }

  function cetakLjkPdf(opts) {
    if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', function () { return cetakLjkPdf(opts); });
    var out = buildLjkPdfDoc(opts);
    return downloadBlob(out.fileName, out.doc.output('arraybuffer'));
  }

  function cetakLjkPaket789() {
    if (!global.jspdf || !global.JSZip) {
      return ensureLjkLibs(['jspdf', 'jszip'], function () { return !!(global.jspdf && global.JSZip); }, 'PDF & ZIP', cetakLjkPaket789);
    }
    var zip = new global.JSZip();
    var mpRaw = S.tplMapel || '';
    var mp = mpRaw === '__custom__' ? String(S.tplMapelCustom || '').trim() : mpRaw;
    ['7', '8', '9'].forEach(function (j) {
      var out = buildLjkPdfDoc({ jen: j, mapel: mpRaw });
      zip.file(out.fileName, out.doc.output('arraybuffer'));
    });
    var mpSlug = mp ? mp.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') : 'Umum';
    return zip.generateAsync({ type: 'blob' }).then(function (blob) {
      return downloadBlob('Template-LJK-' + mpSlug + '-Kelas-7-8-9-' + (S.kertas || 'A4') + '.zip', blob);
    });
  }

  function renderAturView(c) {
    var archRO = isLjkArchive(), disA = archRO ? ' disabled' : '';
    var F = [['sekolah', 'Nama sekolah'], ['tp', 'Tahun pelajaran'], ['sem', 'Semester'], ['kelas', 'Kelas bawaan'], ['tgl', 'Tanggal ujian cadangan'], ['guru', 'Nama guru'], ['nipG', 'NIP guru'], ['kepsek', 'Nama kepala sekolah'], ['nipK', 'NIP kepala sekolah'], ['kkm', 'KKM']];
    var sisTxt = (S.sis || []).map(function (s) { return [s.no || '', s.nama, s.kelas || ''].join(';'); }).join('\n');

    c.innerHTML =
      UI.pageHead('Pengaturan LJK, Template & Cadangan', 'Sinkronisasi Cloud Google Sheets, cetak template LJK, daftar siswa, dan backup JSON.') +
      '<div class="card"><h3>' + UI.ico('cloud-check', 16) + ' Sinkronisasi Google Sheets & Drive</h3>' +
      '<p class="hint">Simpan hasil LJK, kunci, template, dan foto bukti ke Google Sheets/Drive sekolah.</p>' +
      '<div class="row-wrap">' +
      '<button class="btn btn-p" type="button" id="ljk-sync-now"' + disA + '>' + UI.ico('cloud-arrow-up', 15) + ' Simpan ke Sheets Sekarang</button>' +
      '<button class="btn" type="button" id="ljk-pull-now">' + UI.ico('download', 15) + ' Muat dari Sheets & Roster</button>' +
      '</div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="ljk-foto-on" ' + (S.foto !== false ? 'checked' : '') + disA + '> Unggah foto bukti LJK otomatis ke Google Drive</label>' +
      '</div>' +
      '<div class="card"><h3>Cetak Template LJK Resmi per Mapel &amp; Kelas 7, 8, 9</h3><p class="hint">Cetak skala 100% (Actual Size). Memilih Mapel &amp; Jenjang akan mencetak label kelas/mapel dan menandai bulatan mapel otomatis tanpa mengubah koordinat kamera OMR.</p>' +
      '<div class="grid2">' +
      '<div><label>Jenjang Kelas</label><select id="ljk-tplj">' + jenOptions(S.tplJen || '', 'Umum (Kosong)') + '</select></div>' +
      '<div><label>Mata Pelajaran</label><select id="ljk-tplm"><option value="">Umum (Siswa Hitamkan Sendiri)</option>' + mapelOptions(S.tplMapel || '') + '<option value="__custom__"' + (S.tplMapel === '__custom__' ? ' selected' : '') + '>Lainnya (Ketik Sendiri)</option></select></div>' +
      '<div id="ljk-tplmc-box"' + (S.tplMapel === '__custom__' ? '' : ' hidden') + '><label>Nama Mapel Kustom</label><input id="ljk-tplmc" value="' + esc(S.tplMapelCustom || '') + '" placeholder="mis. Bahasa Daerah"></div>' +
      '<div><label>Judul Ujian (opsional)</label><input id="ljk-tpljdl" value="' + esc(S.tplJudul || '') + '" placeholder="ASESMEN SUMATIF AKHIR SEMESTER ' + esc(String(S.cfg.sem || '').toUpperCase()) + '"></div>' +
      '<div><label>Ukuran Kertas</label><select id="ljk-lkt"><option' + (S.kertas !== 'F4' ? ' selected' : '') + '>A4</option><option' + (S.kertas === 'F4' ? ' selected' : '') + '>F4</option></select></div>' +
      '<div><label>Warna Cetak</label><select id="ljk-lkw"><option value="biru"' + (S.lw !== 'abu' ? ' selected' : '') + '>Biru (Printer Berwarna)</option><option value="abu"' + (S.lw === 'abu' ? ' selected' : '') + '>Abu-abu Muda (Hitam Putih)</option></select></div>' +
      '</div>' +
      '<div class="row-wrap" style="margin-top:10px">' +
      '<button class="btn btn-p" type="button" id="ljk-cetak-btn">' + UI.ico('print', 15) + ' Unduh PDF Template LJK</button>' +
      '<button class="btn btn-sky" type="button" id="ljk-cetak-3btn">' + UI.ico('download', 15) + ' Unduh Paket Kelas 7, 8 &amp; 9 (.zip)</button>' +
      '</div></div>' +
      '<div class="card"><h3>Identitas Sekolah & Pengesahan</h3><div class="grid2">' +
      F.map(function (f) { return '<div><label>' + f[1] + '</label><input data-cfg="' + f[0] + '" value="' + esc(S.cfg[f[0]]) + '"' + disA + '></div>'; }).join('') +
      '<div><label>Mata pelajaran aktif</label><select data-cfg="mapel"' + disA + '>' + mapelOptions(S.cfg.mapel) + '</select></div></div></div>' +
      '<div class="card"><h3>Daftar Siswa untuk Auto-Cocok Nomor Peserta</h3><p class="hint">Format: NomorPeserta;Nama;Kelas per baris, atau tarik otomatis dari Master Siswa SmartEdu.</p>' +
      '<textarea id="ljk-ssis" rows="5"' + disA + '>' + esc(sisTxt) + '</textarea>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn btn-p" type="button" id="ljk-sis-simpan"' + disA + '>Simpan Daftar</button><button class="btn btn-sky" type="button" id="ljk-sis-tarik">Tarik dari Master SmartEdu</button><input type="file" id="ljk-sisf" accept=".csv,.txt" style="width:auto"' + disA + '></div>' +
      '<p class="hint" id="ljk-sism">' + (S.sis || []).length + ' siswa tersimpan.</p></div>' +
      '<div class="card"><h3>Template Pembacaan & Kepekaan</h3>' +
      '<label>Template aktif</label><select id="ljk-tsel"' + disA + '><option value="std"' + (S.at === 'std' ? ' selected' : '') + '>Standar ASAS Ganjil (30 PG, 5 Kompleks, 5 B/S)</option>' +
      (S.tpl || []).map(function (t) { return '<option value="' + esc(t.id) + '"' + (S.at === t.id ? ' selected' : '') + '>' + esc(t.nama) + ' (PG)</option>'; }).join('') + '</select>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn" type="button" id="ljk-tnew"' + disA + '>Tambah Template dari Foto</button><button class="btn btn-d" type="button" id="ljk-tdel"' + disA + '>Hapus Template</button></div>' +
      '<label>Batas bulatan dianggap terisi: <span id="ljk-v1">' + Math.round(S.thr * 100) + '</span>%</label><input type="range" id="ljk-thr" min="10" max="70" value="' + Math.round(S.thr * 100) + '"' + disA + '>' +
      '<label>Batas gelap pensil: <span id="ljk-v2">' + S.tv + '</span></label><input type="range" id="ljk-tv" min="80" max="200" value="' + S.tv + '"' + disA + '>' +
      '</div>' +
      '<div class="card"><h3>Cadangan & Pulihkan Data LJK (JSON)</h3>' +
      '<div class="row-wrap"><button class="btn" type="button" id="ljk-bak-dl">' + UI.ico('download', 15) + ' Unduh Cadangan JSON</button><input type="file" id="ljk-rf" accept=".json,application/json" style="width:auto"' + disA + '><button class="btn btn-d" type="button" id="ljk-rs"' + disA + '>Hapus Semua Hasil LJK</button></div>' +
      '<div style="margin-top:10px"><button class="btn sm" type="button" id="ljk-tur-btn">Mulai Panduan Singkat LJK</button></div></div>';

    bindAturEvents(c);
  }

  function bindAturEvents(c) {
    c.querySelector('#ljk-sync-now').onclick = function () { syncToCloud(false); };
    c.querySelector('#ljk-pull-now').onclick = function () { pullFromCloud(true).then(function () { if (c.querySelector('#ljk-pull-now')) renderAturView(c); }); };
    c.querySelector('#ljk-cetak-btn').onclick = function () { cetakLjkPdf(); };
    c.querySelector('#ljk-cetak-3btn').onclick = cetakLjkPaket789;
    c.querySelector('#ljk-tplj').onchange = function (e) { S.tplJen = e.target.value; saveState(); };
    c.querySelector('#ljk-tplm').onchange = function (e) {
      S.tplMapel = e.target.value;
      var box = c.querySelector('#ljk-tplmc-box');
      if (box) box.hidden = S.tplMapel !== '__custom__';
      saveState();
    };
    c.querySelector('#ljk-tplmc').oninput = function (e) { S.tplMapelCustom = e.target.value; saveState(); };
    c.querySelector('#ljk-tpljdl').oninput = function (e) { S.tplJudul = e.target.value; saveState(); };
    c.querySelector('#ljk-foto-on').onchange = function (e) { S.foto = e.target.checked; saveState(); };
    c.querySelector('#ljk-lkt').onchange = function (e) { S.kertas = e.target.value; saveState(); };
    c.querySelector('#ljk-lkw').onchange = function (e) { S.lw = e.target.value; saveState(); };
    c.querySelector('#ljk-tsel').onchange = function (e) { S.at = e.target.value; saveState(); B = E.buildBubbles(S); };
    c.querySelector('#ljk-tnew').onclick = function () {
      tmode = true;
      global.SEApp.go('ljk-scan').then(function () { document.getElementById('ljk-fg').click(); });
    };
    c.querySelector('#ljk-tdel').onclick = function (e) {
      if (S.at === 'std') return UI.toast('Template standar tidak dapat dihapus.', 'err');
      var b = e.currentTarget;
      if (!b.dataset.s) { b.dataset.s = '1'; b.textContent = 'Ketuk lagi untuk hapus'; return; }
      S.tpl = S.tpl.filter(function (t) { return t.id != S.at; });
      S.at = 'std'; saveState(); B = E.buildBubbles(S);
      renderAturView(c);
    };
    c.querySelector('#ljk-sis-simpan').onclick = function () {
      S.sis = document.getElementById('ljk-ssis').value.split(/\r?\n/).map(function (l) {
        return l.split(/[\t;,]/).map(function (x) { return x.trim(); });
      }).filter(function (a, i) {
        return a[0] && !(i === 0 && /^(no|nomor|nama|nis)/i.test(a[0]));
      }).map(function (a) {
        return /^[\d\- ]+$/.test(a[0]) && a.length > 1 ? { no: a[0].replace(/\D/g, ''), nama: a[1], kelas: a[2] || '' } : { no: '', nama: a[0], kelas: a[1] || '' };
      });
      S.sisTs = nextTs();
      saveState();
      refreshDatalist();
      document.getElementById('ljk-sism').textContent = S.sis.length + ' siswa tersimpan.';
      UI.toast(S.sis.length + ' siswa tersimpan.', 'ok');
    };
    c.querySelector('#ljk-sis-tarik').onclick = function () {
      pullFromCloud(true).then(function () { if (c.querySelector('#ljk-sis-tarik')) renderAturView(c); });
    };
    c.querySelector('#ljk-sisf').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) { document.getElementById('ljk-ssis').value = t; c.querySelector('#ljk-sis-simpan').click(); });
    };
    c.querySelector('#ljk-bak-dl').onclick = function () {
      downloadBlob('Cadangan-LJK-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ app: 'koreksi-ljk', v: 1, data: S }));
    };
    c.querySelector('#ljk-rf').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var j = JSON.parse(txt), d = j.data;
        if (j.app !== 'koreksi-ljk' || !d || !d.cfg || !Array.isArray(d.hasil)) throw new Error('Berkas cadangan tidak valid.');
        S.cfg = Object.assign(S.cfg, d.cfg);
        S.keys = d.keys || S.keys;
        S.hasil = d.hasil;
        S.thr = d.thr || 0.3;
        S.tv = d.tv || 140;
        saveState();
        UI.toast('Dipulihkan: ' + d.hasil.length + ' hasil koreksi.', 'ok');
        if (c.querySelector('#ljk-rf')) renderAturView(c);
      }).catch(function (err) { UI.toast(err.message, 'err'); });
    };
    c.querySelector('#ljk-rs').onclick = function (e) {
      var b = e.currentTarget;
      if (!b.dataset.s) { b.dataset.s = '1'; b.textContent = 'Ketuk lagi untuk hapus semua'; return; }
      var delTs = nextTs();
      S.delHasil = S.delHasil || {};
      (S.hasil || []).forEach(function (x) { if (x && x.id !== undefined) S.delHasil[String(x.id)] = delTs; });
      S.hasil = []; saveState();
      UI.toast('Semua hasil LJK lokal dihapus.');
      renderAturView(c);
    };
    c.querySelector('#ljk-tur-btn').onclick = startTour;
    c.oninput = function (e) {
      var t = e.target;
      if (t.dataset.cfg) S.cfg[t.dataset.cfg] = t.dataset.cfg === 'kkm' ? +t.value : t.value;
      else if (t.id === 'ljk-thr') { S.thr = t.value / 100; document.getElementById('ljk-v1').textContent = t.value; }
      else if (t.id === 'ljk-tv') { S.tv = +t.value; document.getElementById('ljk-v2').textContent = t.value; }
      else return;
      saveState();
    };
  }

  /* ---- Tur Panduan Singkat LJK ---- */
  var TUR = [
    { t: 'Selamat datang di Modul Koreksi LJK', x: 'Panduan singkat ini membantu Anda mulai memindai lembar jawaban secara cepat.', v: 'ljk-scan' },
    { t: '1. Atur Data & Roster', x: 'Isi data sekolah, guru, KKM, atau tarik roster siswa langsung dari SmartEdu.', v: 'ljk-atur' },
    { t: '2. Isi Kunci & TP', x: 'Pilih mapel dan paket, atur bobot soal PG, Kompleks, B/S, Isian, serta Tujuan Pembelajaran.', v: 'ljk-kunci' },
    { t: '3. Pindai / Entri LJK', x: 'Ambil foto LJK atau gunakan Entri Manual. Periksa kotak Perlu ditinjau lalu Simpan.', v: 'ljk-scan' },
    { t: '4. Hasil, Katrol & Kirim ke SmartEdu', x: 'Di Hasil, Anda bisa mengekspor PDF/Word/Excel dan mengirim nilai langsung ke Buku Nilai SmartEdu.', v: 'ljk-hasil' },
    { t: '5. Analisis & Remedial', x: 'Lihat KR-20, daya pembeda butir PG, dan cetak lembar penugasan remedial/pengayaan.', v: 'ljk-ana' }
  ];

  function startTour() {
    turIdx = 0;
    showTourStep();
  }
  function showTourStep() {
    var box = document.getElementById('ljk-tur');
    if (!box) return;
    var s = TUR[turIdx];
    global.SEApp.go(s.v).then(function () {
      box.hidden = false;
      document.getElementById('ljk-tt').textContent = s.t;
      document.getElementById('ljk-tx').textContent = s.x;
      document.getElementById('ljk-tp2').textContent = 'Langkah ' + (turIdx + 1) + ' dari ' + TUR.length;
      document.getElementById('ljk-tb').hidden = turIdx === 0;
      document.getElementById('ljk-tn').textContent = turIdx === TUR.length - 1 ? 'Selesai' : 'Berikutnya';
    });
  }

  function initTourListeners() {
    var cls = document.getElementById('ljk-tur-close');
    var prev = document.getElementById('ljk-tb');
    var next = document.getElementById('ljk-tn');
    if (cls) cls.onclick = function () { document.getElementById('ljk-tur').hidden = true; S.tur = 1; saveState(); };
    if (prev) prev.onclick = function () { if (turIdx > 0) { turIdx--; showTourStep(); } };
    if (next) next.onclick = function () {
      if (turIdx >= TUR.length - 1) { document.getElementById('ljk-tur').hidden = true; S.tur = 1; saveState(); }
      else { turIdx++; showTourStep(); }
    };
  }

  global.LjkModule = {
    load: loadLocal,
    applyBootDefaults: applyBootDefaults,
    setRoster: function (rosterList, classList, subjectList, replaceSis) {
      if (Array.isArray(rosterList)) {
        smartRoster = rosterList.slice();
        if (replaceSis || !S.sis || !S.sis.length) {
          S.sis = rosterList.map(function (r) {
            return { no: r.nis || r.no || '', nama: r.nama || r.name || '', kelas: r.kelas || r.className || '', id: r.id || '' };
          });
          S.sisTs = nextTs();
          saveState(true);
        }
      }
      if (Array.isArray(classList)) smartClasses = classList.slice();
      if (Array.isArray(subjectList)) smartSubjects = subjectList.slice();
      refreshDatalist();
    },
    pullFromCloud: pullFromCloud,
    syncToCloud: syncToCloud,
    flush: function () { return flushKunciDraft(activeKunciCtx); },
    flushOfflineQueue: flushOfflineQueue,
    initTourListeners: initTourListeners,
    openManual: openManual,
    getStats: function () {
      var list = getAllScored();
      return { count: list.length, mapel: S.cfg.mapel };
    },
    getScoredResults: function () {
      return loadLocal().then(function () {
        return getAllScored().map(function (x) {
          return {
            id: String(x.id || ''),
            studentId: String(x.studentId || ''),
            nis: String(x.nis || ''),
            nama: String(x.nama || ''),
            kelas: String(x.kelas || ''),
            mapel: String(x.mapel || ''),
            pk: String(x.pk || 'A'),
            tgl: String(x.tgl || ''),
            raw: Number((x.n && x.n.tot) !== undefined ? x.n.tot : (x.fin || 0)) || 0,
            fin: Number(x.fin !== undefined ? x.fin : 0) || 0
          };
        });
      });
    },
    views: {
      'ljk-scan': function (c) { return loadLocal().then(function () { if (!global.SEApp || global.SEApp.view === 'ljk-scan') renderScanView(c); }); },
      'ljk-kunci': function (c) { return loadLocal().then(function () { if (!global.SEApp || global.SEApp.view === 'ljk-kunci') renderKunciView(c); }); },
      'ljk-hasil': function (c) { return loadLocal().then(function () { if (!global.SEApp || global.SEApp.view === 'ljk-hasil') renderHasilView(c); }); },
      'ljk-ana': function (c) { return loadLocal().then(function () { if (!global.SEApp || global.SEApp.view === 'ljk-ana') renderAnalisisView(c); }); },
      'ljk-atur': function (c) { return loadLocal().then(function () { if (!global.SEApp || global.SEApp.view === 'ljk-atur') renderAturView(c); }); }
    }
  };
})(window);
