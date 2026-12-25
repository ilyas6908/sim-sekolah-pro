/**
 * SIM Sekolah Pro — UnifiedBridge
 * Jembatan Single Source of Truth antara SimStore (localStorage), SEStorage (IndexedDB),
 * Bank Modul BIN Deep Learning, Scanner LJK OMR Kamera, Analisis KR-20, Cetak Rapor & GAS Cloud.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function safeLsGet(k) {
    try { return global.localStorage.getItem(k); } catch (e) { return null; }
  }

  function getLogoUrls() {
    var S = global.SimStore;
    var kab = S ? safeLsGet(S.SCHOOL_KAB_LOGO_KEY) : null;
    var sch = S ? safeLsGet(S.SCHOOL_LOGO_KEY) : null;
    return {
      kab: (kab && /^data:image\//i.test(kab)) ? kab : 'assets/logo-kab.png',
      sch: (sch && /^data:image\//i.test(sch)) ? sch : 'assets/logo-sekolah.png'
    };
  }

  function schoolForModules() {
    var S = global.SimStore;
    var st = S ? S.getState() : { school: {} };
    var sc = st.school || {};
    var logos = getLogoUrls();
    return {
      school_name: sc.schoolName || 'SMP NEGERI 1 GONDANG',
      address: sc.address || 'Jl. Raya Karangkuten, Kec. Gondang, Kab. Mojokerto',
      npsn: sc.npsn || '-',
      city: sc.schoolCity || '',
      academic_year: sc.academicYear || '2026/2027',
      semester: sc.semester || 'Ganjil',
      headmaster_name: sc.principalName || "SUBA'I, S.Pd.",
      headmaster_nip: sc.principalNip || '-',
      teacher_name: sc.teacherName || 'Guru Mata Pelajaran',
      teacher_nip: sc.teacherNip || '-',
      logo_kab_url: logos.kab,
      logo_url: logos.sch
    };
  }

  function logoToB64(url) {
    if (!url) return Promise.resolve('');
    if (/^data:image\/[^;]+;base64,(.+)$/i.test(url)) {
      return Promise.resolve(url.replace(/^data:image\/[^;]+;base64,/i, ''));
    }
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var cv = document.createElement('canvas');
          cv.width = img.naturalWidth || 128;
          cv.height = img.naturalHeight || 128;
          cv.getContext('2d').drawImage(img, 0, 0);
          var out = cv.toDataURL('image/png');
          resolve(out.replace(/^data:image\/png;base64,/i, ''));
        } catch (e) { resolve(''); }
      };
      img.onerror = function () { resolve(''); };
      img.src = url;
    });
  }

  function kop(sch) {
    var s = sch || schoolForModules();
    var logos = getLogoUrls();
    var left = s.logo_kab_url || logos.kab;
    var right = s.logo_url || logos.sch;
    return '<table class="kop-t" style="width:100%;border-collapse:collapse;border:0;margin-bottom:10px"><tr>' +
      '<td style="width:64px;border:0;padding:0;vertical-align:middle;text-align:left"><img src="' + esc(left) + '" alt="Logo Daerah" style="height:58px;width:auto;max-width:64px;object-fit:contain"></td>' +
      '<td style="border:0;padding:0 8px;vertical-align:middle;text-align:center"><div style="font-size:15px;font-weight:800;letter-spacing:.02em">' + esc((s.school_name || 'SATUAN PENDIDIKAN').toUpperCase()) + '</div>' +
      '<div style="font-size:10.5px;color:#334155;margin-top:2px">' + esc(s.address || '') + (s.npsn && s.npsn !== '-' ? ' • NPSN ' + esc(s.npsn) : '') + '</div></td>' +
      '<td style="width:64px;border:0;padding:0;vertical-align:middle;text-align:right"><img src="' + esc(right) + '" alt="Logo Sekolah" style="height:58px;width:auto;max-width:64px;object-fit:contain"></td>' +
      '</tr><tr><td colspan="3" style="border:0;padding:4px 0 0"><div style="border-top:3px double #000"></div></td></tr></table>';
  }

  function sigBlock(o) {
    o = o || {};
    var sch = o.sch || schoolForModules();
    var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var d = new Date();
    var dtTxt = o.dateText || (d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear());
    var offW = o.leftOffset !== undefined ? o.leftOffset : '30mm';
    var left = o.leftLabel === null ? '' : ('<div>' + esc(o.leftLabel || 'Mengetahui,') + '</div><div>Kepala Sekolah</div><div style="height:58px"></div><div><b><u>' + esc(sch.headmaster_name || '................................') + '</u></b></div><div>NIP. ' + esc(sch.headmaster_nip || '-') + '</div>');
    var right = '<div>' + esc(sch.city ? (sch.city + ', ') : '') + esc(dtTxt) + '</div><div>' + esc(o.rightLabel || 'Guru Mata Pelajaran') + '</div><div style="height:58px"></div><div><b><u>' + esc(o.name || sch.teacher_name || '................................') + '</u></b></div><div>NIP. ' + esc(o.nip || sch.teacher_nip || '-') + '</div>';
    var cols = offW
      ? ('<colgroup><col style="width:' + esc(offW) + '"><col><col></colgroup>')
      : ('<colgroup><col style="width:50%"><col style="width:50%"></colgroup>');
    return '<table class="sig-t" style="width:100%;table-layout:fixed;border:0;border-collapse:collapse;margin-top:16px;font-size:12px;break-inside:avoid">' + cols + '<tr>' +
      (offW ? '<td style="width:' + esc(offW) + ';border:0;padding:0">&nbsp;</td>' : '') +
      '<td style="border:0;vertical-align:top;padding:0 10px 0 0">' + left + '</td>' +
      '<td style="border:0;vertical-align:top;padding:0 0 0 8px">' + right + '</td>' +
      '</tr></table>';
  }

  function calcPageRule(paperName, isLand) {
    var isF4 = String(paperName || 'A4').toUpperCase() === 'F4';
    if (isF4) return isLand ? '330mm 215mm' : '215mm 330mm';
    return 'A4 ' + (isLand ? 'landscape' : 'portrait');
  }

  function printHtml(bodyHtml, landscape, fname, opts) {
    opts = opts || {};
    var area = document.getElementById('print-area');
    var credit = (global.SEUi && global.SEUi.getCredit) ? global.SEUi.getCredit() : ('SIM Sekolah Pro by Ilyas Auliya Alqarany @' + new Date().getFullYear());
    var stamp = (global.SEUi && global.SEUi.printStamp) ? global.SEUi.printStamp(new Date()) : '';
    var initPaper = String(opts.paper || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4';
    var initLand = Boolean(landscape);
    var stEl = document.getElementById('pgstyle');
    if (!stEl) { stEl = document.createElement('style'); stEl.id = 'pgstyle'; document.head.appendChild(stEl); }
    function applyPageCss(ppr, lnd) {
      stEl.textContent = '@page{size:' + calcPageRule(ppr, lnd) + ';margin:10mm;}';
    }
    applyPageCss(initPaper, initLand);
    if (area) {
      area.innerHTML = bodyHtml + '<div class="se-doc-footer"><span>' + esc(credit) + '</span><span>' + esc(stamp) + '</span></div>';
    }
    var modalUi = global.SEUi && global.SEUi.modal;
    if (modalUi && bodyHtml.length < 450000) {
      var modeKey = initPaper + '-' + (initLand ? 'L' : 'P');
      var previewBody = '<div class="row-wrap" style="justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">' +
        '<div class="row-wrap" style="gap:6px;align-items:center;">' +
        '<span class="hint" style="margin:0;">Kertas:</span>' +
        '<select id="ub_pg_mode" class="inp sm" style="width:auto;min-width:190px;">' +
        '<option value="A4-P"' + (modeKey === 'A4-P' ? ' selected' : '') + '>A4 Portrait (210&times;297 mm)</option>' +
        '<option value="A4-L"' + (modeKey === 'A4-L' ? ' selected' : '') + '>A4 Landscape (297&times;210 mm)</option>' +
        '<option value="F4-P"' + (modeKey === 'F4-P' ? ' selected' : '') + '>F4 Portrait (215&times;330 mm)</option>' +
        '<option value="F4-L"' + (modeKey === 'F4-L' ? ' selected' : '') + '>F4 Landscape (330&times;215 mm)</option>' +
        '</select></div>' +
        '<button type="button" class="btn btn-p sm" id="ub_do_print">Cetak / Simpan PDF via Browser</button></div>' +
        '<div id="ub_prev_sheet" style="max-height:68vh;overflow:auto;background:#fff;color:#000;padding:14px;border-radius:10px;border:1px solid #cbd5e1;">' + bodyHtml + '</div>';
      var handle = modalUi({
        title: 'Pratinjau Cetak — ' + (fname || 'Dokumen'),
        wide: true,
        noFooter: true,
        body: previewBody,
        onOpen: function (root) {
          var sel = root.querySelector('#ub_pg_mode');
          var sheet = root.querySelector('#ub_prev_sheet');
          if (sel) {
            sel.onchange = function () {
              var parts = String(sel.value || 'A4-P').split('-');
              var ppr = parts[0], lnd = parts[1] === 'L';
              applyPageCss(ppr, lnd);
              if (sheet) {
                sheet.style.minWidth = (lnd ? (ppr === 'F4' ? '1060px' : '960px') : 'auto');
              }
            };
          }
          var btn = root.querySelector('#ub_do_print');
          if (btn) {
            btn.onclick = function () {
              if (handle && handle.close) handle.close();
              setTimeout(function () { try { global.print(); } catch (e) {} }, 120);
            };
          }
        }
      });
    } else {
      setTimeout(function () { try { global.print(); } catch (e) {} }, 120);
    }
  }

  function ensureModuleShims() {
    var sch = schoolForModules();
    var S = global.SimStore;
    var st = S ? S.getState() : { school: {}, students: [], staff: [], wakaBell: {} };
    var clsSet = {};
    (st.wakaBell && st.wakaBell.classesList || []).forEach(function (c) { if (c) clsSet[c] = 1; });
    (st.students || []).forEach(function (stu) { if (stu.className) clsSet[stu.className] = 1; });
    var classes = Object.keys(clsSet).sort().map(function (c) { return { id: c, name: c }; });
    var subjSet = {};
    if (st.school && st.school.defaultSubject) subjSet[st.school.defaultSubject] = 1;
    (st.wakaSchedule || []).forEach(function (w) { if (w.subject) subjSet[w.subject] = 1; });
    var subjects = Object.keys(subjSet).sort().map(function (n) { return { id: n, name: n }; });

    if (!global.SEApp) global.SEApp = {};
    if (!global.SEApp.view) global.SEApp.view = 'ljk-scan';
    global.SEApp.go = global.SEApp.go || function (viewId) {
      if (typeof omrSwitchFn === 'function') return omrSwitchFn(viewId);
      return Promise.resolve();
    };

    if (!global.SmartEduModule) global.SmartEduModule = {};
    global.SmartEduModule.state = global.SmartEduModule.state || {};
    global.SmartEduModule.state.boot = {
      name: sch.teacher_name,
      nip: sch.teacher_nip,
      role: 'GURU',
      school: sch,
      period: { academic_year: sch.academic_year, semester: sch.semester },
      classes: classes,
      subjects: subjects,
      all_classes: classes
    };
    global.SmartEduModule.getViewPeriod = function () {
      return { academic_year: sch.academic_year, semester: sch.semester };
    };
    global.SmartEduModule.isArchiveView = function () { return false; };
    global.SmartEduModule.kop = kop;
    global.SmartEduModule.sigBlock = sigBlock;
    global.SmartEduModule.printHtml = printHtml;
    global.SmartEduModule.hydrate = function () {
      if (global.SEUi && global.SEUi.hydrateIcons) global.SEUi.hydrateIcons(document.body);
    };
    global.SmartEduModule.api = function (act) {
      if (act === 'ljkKepsekRekap' && global.SEApi && global.SEApi.hasServer()) {
        return global.SEApi.call(global.SEApp.token, 'ljkKepsekRekap', {});
      }
      return Promise.resolve({ rows: [] });
    };
  }

  var omrSwitchFn = null;

  function syncRosterToLjk(replaceSis) {
    ensureModuleShims();
    var S = global.SimStore;
    if (!S || !global.LjkModule) return Promise.resolve(0);
    var st = S.getState();
    var roster = (st.students || []).map(function (s) {
      return { id: s.id, nis: s.nis || s.nisn || '', nama: s.name, kelas: s.className || '' };
    });
    var boot = global.SmartEduModule.state.boot;
    return global.LjkModule.load().then(function () {
      global.LjkModule.applyBootDefaults(boot);
      if (typeof global.LjkModule.setRoster === 'function') {
        global.LjkModule.setRoster(roster, boot.classes, boot.subjects, !!replaceSis);
      }
      return roster.length;
    });
  }

  function syncLjkScoresToGradebook() {
    var S = global.SimStore;
    if (!S || !global.LjkModule || typeof global.LjkModule.getScoredResults !== 'function') {
      return Promise.resolve({ synced: 0, unmatched: 0 });
    }
    return global.LjkModule.getScoredResults().then(function (results) {
      if (!results || !results.length) return { synced: 0, unmatched: 0 };
      var synced = 0, unmatched = 0;
      S.mutate(function (s) {
        S.syncStudentsToModules();
        results.forEach(function (r) {
          var targetName = String(r.nama || '').trim().toLowerCase();
          var targetNis = String(r.nis || '').trim();
          var g = s.grades.find(function (x) {
            return (r.studentId && x.studentId === r.studentId) ||
              (targetNis && x.nis === targetNis) ||
              (targetName && String(x.name || '').trim().toLowerCase() === targetName);
          });
          if (g) {
            g.sas = Math.min(100, Math.max(0, Math.round(Number(r.fin || 0) * 10) / 10));
            g.curved = null;
            synced++;
          } else {
            unmatched++;
          }
        });
      }, 'Sinkron LJK OMR ke Buku Nilai', synced + ' nilai disinkronkan ke kolom SAS');
      return { synced: synced, unmatched: unmatched };
    });
  }

  function buildBinCtx(onUpdated) {
    ensureModuleShims();
    var sch = schoolForModules();
    var logos = getLogoUrls();
    return {
      LOGO: logos.sch,
      LOGO_KAB: logos.kab,
      logoSrc: function (u) { return u || logos.sch; },
      logoToB64: logoToB64,
      kop: kop,
      sigBlock: sigBlock,
      printHtml: printHtml,
      modal: function (o) {
        return global.SEUi.modal(Object.assign({}, o, {
          okLabel: o.okText || o.okLabel || 'Simpan',
          cancelLabel: o.cancelText || o.cancelLabel || 'Tutup',
          noFooter: o.hideOk && (!o.cancelText && !o.cancelLabel) ? false : o.noFooter
        }));
      },
      confirmBox: function (msg, cb, okTxt) {
        return global.SEUi.modal({
          title: 'Konfirmasi',
          body: '<p style="margin:8px 0">' + msg + '</p>',
          okLabel: okTxt || 'Ya, Lanjutkan',
          onOk: cb
        });
      },
      toast: function (m, t) {
        if (global.SimUI) global.SimUI.toast(t === 'err' ? 'Peringatan' : 'Pustaka BIN', m, t === 'err' ? 'ERROR' : 'BIN-DL');
        else if (global.SEUi) global.SEUi.toast(m, t);
      },
      seScope: function () { return 'simpro_default'; },
      isRO: function () { return false; },
      offlineMode: true,
      S: { boot: global.SmartEduModule.state.boot },
      onIdentityUpdated: function (saved) {
        var S = global.SimStore;
        if (S && saved) {
          S.mutate(function (st) {
            st.school.schoolName = saved.school_name || st.school.schoolName;
            st.school.address = saved.address || st.school.address;
            st.school.npsn = saved.npsn || st.school.npsn;
            st.school.schoolCity = saved.city || st.school.schoolCity;
            st.school.academicYear = saved.academic_year || st.school.academicYear;
            st.school.semester = saved.semester || st.school.semester;
            st.school.teacherName = saved.teacher_name || st.school.teacherName;
            st.school.teacherNip = saved.teacher_nip || st.school.teacherNip;
            st.school.principalName = saved.headmaster_name || st.school.principalName;
            st.school.principalNip = saved.headmaster_nip || st.school.principalNip;
          }, 'Sinkron Identitas dari Pustaka BIN');
          if (saved.logo_url && /^data:image\//i.test(saved.logo_url)) {
            try { localStorage.setItem(S.SCHOOL_LOGO_KEY, saved.logo_url); } catch (e) {}
          }
          if (saved.logo_kab_url && /^data:image\//i.test(saved.logo_kab_url)) {
            try { localStorage.setItem(S.SCHOOL_KAB_LOGO_KEY, saved.logo_kab_url); } catch (e) {}
          }
          if (global.SimAppRefreshIdentity) global.SimAppRefreshIdentity();
        }
        if (typeof onUpdated === 'function') onUpdated(saved);
      }
    };
  }

  function mountBinLibrary(container) {
    if (!container) return;
    if (!global.BinDeepLearningModule || !Array.isArray(global.BIN_DL_SEED)) {
      container.innerHTML = '<div class="sub-card">Sedang memuat Bank Modul Bahasa Indonesia Deep Learning (33 Perangkat)...</div>';
      return;
    }
    var ctx = buildBinCtx();
    // Selalu sinkronkan profil SIM Sekolah terbaru ke offline identity BIN-DL agar Kop Surat sama persis
    global.BinDeepLearningModule.saveOfflineIdentity(ctx.S.boot.school);
    container.innerHTML = '<div id="bindlMount"></div>';
    global.BinDeepLearningModule.render(container.querySelector('#bindlMount'), ctx);
  }

  var OMR_TABS = [
    { id: 'ljk-scan', label: '1. Pindai Kamera / Entri LJK' },
    { id: 'ljk-kunci', label: '2. Kunci, TP & Bank LJK' },
    { id: 'ljk-hasil', label: '3. Hasil, Katrol & Ekspor' },
    { id: 'ljk-ana', label: '4. Analisis KR-20 & Remedial KM' },
    { id: 'ljk-atur', label: '5. Template ASAS & Backup' }
  ];

  function mountOmrScanner(container, initialSub) {
    if (!container) return;
    if (!global.LjkModule || !global.LjkEngine) {
      container.innerHTML = '<div class="sub-card">Modul Koreksi LJK OMR belum termuat. Muat ulang halaman jika baru offline pertama kali.</div>';
      return;
    }
    var activeTab = initialSub && /^ljk-/.test(initialSub) ? initialSub : (global.SEApp && /^ljk-/.test(global.SEApp.view) ? global.SEApp.view : 'ljk-scan');
    container.innerHTML =
      '<div class="sub-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><strong>Scanner LJK OMR Kamera (Warp 1132&times;1600 &bull; Deteksi Otsu &bull; Psikometri KR-20)</strong>' +
      '<div id="ljk-msg" style="font-size:0.78rem;color:var(--accent);font-weight:700;">Terhubung ke Roster Siswa &amp; Buku Nilai KKTP SIM Sekolah Pro.</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button type="button" class="btn-outline btn-sm" id="ub_sync_roster">Tarik Roster Siswa SIM</button>' +
      '<button type="button" class="btn-primary btn-sm" id="ub_push_grades">Sinkron Skor OMR &rarr; Kolom SAS Nilai</button>' +
      '</div></div>' +
      '<div class="ws-subtabs" id="ub_omr_tabs" style="margin-bottom:10px;">' +
      OMR_TABS.map(function (t) {
        return '<button type="button" class="ws-subtab ' + (activeTab === t.id ? 'is-active' : '') + '" data-omr-tab="' + t.id + '">' + esc(t.label) + '</button>';
      }).join('') +
      '</div>' +
      '<div id="omrMount"><div class="sub-card">Menyiapkan Scanner LJK OMR...</div></div>';

    var host = container.querySelector('#omrMount');
    function openTab(tabId) {
      activeTab = tabId || 'ljk-scan';
      global.SEApp.view = activeTab;
      container.querySelectorAll('[data-omr-tab]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-omr-tab') === activeTab);
      });
      return syncRosterToLjk(false).then(function () {
        if (global.LjkModule.views && global.LjkModule.views[activeTab]) {
          return global.LjkModule.views[activeTab](host);
        }
      });
    }
    omrSwitchFn = openTab;

    container.querySelectorAll('[data-omr-tab]').forEach(function (b) {
      b.onclick = function () { openTab(b.getAttribute('data-omr-tab')); };
    });
    container.querySelector('#ub_sync_roster').onclick = function () {
      syncRosterToLjk(true).then(function (cnt) {
        if (global.SimUI) global.SimUI.toast('Roster Siswa Ditarik', cnt + ' siswa dari Buku Induk disinkronkan ke Scanner LJK OMR.', 'SINKRON');
        openTab(activeTab);
      });
    };
    container.querySelector('#ub_push_grades').onclick = function () {
      syncLjkScoresToGradebook().then(function (res) {
        if (!res.synced) {
          if (global.SimUI) global.SimUI.toast('Belum Ada Skor OMR', 'Pindai/entri LJK siswa yang terdaftar di Daftar Siswa terlebih dahulu.', 'INFO');
          return;
        }
        if (global.SimUI) global.SimUI.toast('Nilai SAS Diperbarui', res.synced + ' skor LJK OMR masuk ke Buku Nilai KKTP' + (res.unmatched ? ' (' + res.unmatched + ' belum cocok)' : '') + '.', 'TERSIMPAN');
      });
    };

    ensureModuleShims();
    if (typeof global.LjkModule.initTourListeners === 'function') global.LjkModule.initTourListeners();
    openTab(activeTab);
  }

  var CLOUD_SESSION_KEY = 'se26_pro_cloud_session_v1';
  var AUTO_SYNC_KEY = 'se26_pro_autosync_v1';
  var _autoSyncTimer = null;
  var _suppressAutoSync = false;
  var _autoSyncInitialized = false;

  function safeJsonParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }

  function safeLsSet(k, v) {
    try {
      if (v === null || v === undefined) global.localStorage.removeItem(k);
      else global.localStorage.setItem(k, String(v));
    } catch (e) {}
  }

  function currentGasScopeUrl() {
    if (!global.SEApi) return '';
    return global.SEApi.isGasHosted() ? '__HOSTED__' : global.SEApi.getGasUrl();
  }

  function getCloudSession() {
    var obj = safeJsonParse(safeLsGet(CLOUD_SESSION_KEY), null);
    if (!obj || !obj.token) return null;
    var curUrl = currentGasScopeUrl();
    if (curUrl && obj.gasUrl && obj.gasUrl !== curUrl) return null;
    return obj;
  }

  function saveCloudSession(sess) {
    if (!sess || !sess.token) {
      safeLsSet(CLOUD_SESSION_KEY, null);
      return null;
    }
    var stored = {
      token: String(sess.token),
      user: sess.user || null,
      gasUrl: currentGasScopeUrl(),
      signedInAt: new Date().toISOString()
    };
    safeLsSet(CLOUD_SESSION_KEY, JSON.stringify(stored));
    return stored;
  }

  function getAutoSyncConfig() {
    var cfg = safeJsonParse(safeLsGet(AUTO_SYNC_KEY), null) || {};
    return {
      enabled: Boolean(cfg.enabled),
      pending: Boolean(cfg.pending),
      lastSyncAt: cfg.lastSyncAt || '',
      lastSyncStatus: cfg.lastSyncStatus || '',
      lastRestoreAt: cfg.lastRestoreAt || '',
      lastError: cfg.lastError || ''
    };
  }

  function updateAutoSyncConfig(patch) {
    var cur = getAutoSyncConfig();
    var next = Object.assign({}, cur, patch || {});
    safeLsSet(AUTO_SYNC_KEY, JSON.stringify(next));
    return next;
  }

  function setAutoSyncEnabled(on) {
    var cfg = updateAutoSyncConfig({ enabled: Boolean(on) });
    if (cfg.enabled && getCloudSession() && global.SEApi && global.SEApi.hasServer()) {
      scheduleAutoCloudSync(800);
    }
    return cfg;
  }

  function loginCloudGas(username, password) {
    if (!global.SEApi || !global.SEApi.hasServer()) {
      return Promise.reject(new Error('Simpan URL Web App Google Apps Script (/exec) terlebih dahulu.'));
    }
    var u = String(username || '').trim();
    var p = String(password || '');
    if (!u || !p) return Promise.reject(new Error('Username dan password wajib diisi.'));
    return global.SEApi.call(null, 'login', { username: u, password: p }).then(function (data) {
      if (!data || !data.token) throw new Error('Token sesi tidak diterima dari server GAS.');
      return saveCloudSession({ token: data.token, user: data.user || { name: u, role: 'GURU' } });
    });
  }

  function logoutCloudGas() {
    var sess = getCloudSession();
    saveCloudSession(null);
    updateAutoSyncConfig({ pending: false });
    if (sess && sess.token && global.SEApi && global.SEApi.hasServer()) {
      return global.SEApi.call(sess.token, 'logout', {}).catch(function () {});
    }
    return Promise.resolve();
  }

  function exportUnifiedSnapshot() {
    var S = global.SimStore;
    if (!S) throw new Error('SimStore belum siap.');
    var baseBackup = safeJsonParse(S.exportAllJson(), {});
    var logos = {};
    var kab = safeLsGet(S.SCHOOL_KAB_LOGO_KEY);
    var sch = safeLsGet(S.SCHOOL_LOGO_KEY);
    if (kab && /^data:image\//i.test(kab)) logos.kab = kab;
    if (sch && /^data:image\//i.test(sch)) logos.school = sch;
    var dlBackup = null;
    if (global.BinDeepLearningModule && typeof global.BinDeepLearningModule.exportScopeBackup === 'function') {
      dlBackup = safeJsonParse(global.BinDeepLearningModule.exportScopeBackup('simpro_default'), null);
    }
    var st = S.getState();
    return {
      format: 'SIM_SEKOLAH_PRO_CLOUD_V1',
      version: '3.3.3',
      savedAt: new Date().toISOString(),
      data: baseBackup.data || st,
      agendas: baseBackup.agendas || [],
      logos: logos,
      dlBackup: dlBackup,
      summary: {
        schoolName: (st.school && st.school.schoolName) || 'Multi-Sekolah',
        students: (st.students || []).length,
        staff: (st.staff || []).length,
        grades: (st.grades || []).length,
        schedule: (st.wakaSchedule || []).length,
        documents: (st.documents || []).length
      }
    };
  }

  function applyUnifiedSnapshot(rawSnap) {
    var S = global.SimStore;
    if (!S) throw new Error('SimStore belum siap.');
    var snap = typeof rawSnap === 'string' ? JSON.parse(rawSnap) : rawSnap;
    if (!snap || typeof snap !== 'object' || (!snap.data && !snap.school)) {
      throw new Error('Data snapshot dari Cloud GAS tidak valid.');
    }
    _suppressAutoSync = true;
    try {
      var payloadText = JSON.stringify(snap.data ? { data: snap.data, agendas: snap.agendas || [] } : { data: snap });
      S.importAllJson(payloadText);
      if (snap.logos && typeof snap.logos === 'object') {
        if (snap.logos.school && /^data:image\//i.test(snap.logos.school)) safeLsSet(S.SCHOOL_LOGO_KEY, snap.logos.school);
        if (snap.logos.kab && /^data:image\//i.test(snap.logos.kab)) safeLsSet(S.SCHOOL_KAB_LOGO_KEY, snap.logos.kab);
      }
      if (snap.dlBackup && global.BinDeepLearningModule && typeof global.BinDeepLearningModule.importScopeBackup === 'function') {
        global.BinDeepLearningModule.importScopeBackup('simpro_default', JSON.stringify(snap.dlBackup));
      }
      updateAutoSyncConfig({ lastRestoreAt: new Date().toISOString(), pending: false, lastError: '' });
      if (typeof global.SimAppRefreshIdentity === 'function') global.SimAppRefreshIdentity();
    } finally {
      setTimeout(function () { _suppressAutoSync = false; }, 100);
    }
    return snap.summary || {};
  }

  function pushCloudSnapshot(opts) {
    opts = opts || {};
    if (!global.SEApi || !global.SEApi.hasServer()) {
      return Promise.reject(new Error('URL Server GAS belum terhubung.'));
    }
    var sess = getCloudSession();
    if (!sess || !sess.token) {
      return Promise.reject(new Error('Masuk akun Cloud GAS terlebih dahulu di panel Login Cloud.'));
    }
    if (!navigator.onLine) {
      updateAutoSyncConfig({ pending: true, lastError: 'Perangkat sedang offline — dijadwalkan ulang otomatis.' });
      return Promise.reject(new Error('Perangkat offline. Perubahan menunggu koneksi internet.'));
    }
    var snap = exportUnifiedSnapshot();
    var jsonStr = JSON.stringify(snap);
    return global.SEApi.call(sess.token, 'simSnapshotSave', {
      scope: opts.scope || 'simpro_default',
      snapshotJson: jsonStr,
      meta: snap.summary
    }).then(function (res) {
      updateAutoSyncConfig({
        pending: false,
        lastSyncAt: (res && res.updated_at) || new Date().toISOString(),
        lastSyncStatus: 'Tersinkron (' + Math.round((res && res.bytes ? res.bytes : jsonStr.length) / 1024) + ' KB • ' + ((res && res.chunks) || 1) + ' chunk)',
        lastError: ''
      });
      return res;
    }).catch(function (err) {
      var msg = (err && err.message) || String(err);
      if (/sesi berakhir|AUTH/i.test(msg)) saveCloudSession(null);
      updateAutoSyncConfig({ pending: true, lastError: msg });
      throw err;
    });
  }

  function pullCloudSnapshot(opts) {
    opts = opts || {};
    if (!global.SEApi || !global.SEApi.hasServer()) {
      return Promise.reject(new Error('URL Server GAS belum terhubung.'));
    }
    var sess = getCloudSession();
    if (!sess || !sess.token) {
      return Promise.reject(new Error('Masuk akun Cloud GAS terlebih dahulu untuk mengunduh snapshot.'));
    }
    return global.SEApi.call(sess.token, 'simSnapshotGet', {
      scope: opts.scope || 'simpro_default'
    }).then(function (res) {
      if (!res || !res.exists || !res.snapshotJson) {
        return { exists: false, snapshot: null, meta: null, updated_at: '', updated_by: '' };
      }
      var parsed = safeJsonParse(res.snapshotJson, null);
      return {
        exists: Boolean(parsed),
        snapshot: parsed,
        meta: res.meta || (parsed && parsed.summary) || null,
        updated_at: res.updated_at || '',
        updated_by: res.updated_by || ''
      };
    });
  }

  function scheduleAutoCloudSync(delayMs) {
    if (_suppressAutoSync) return;
    var cfg = getAutoSyncConfig();
    if (!cfg.enabled) return;
    if (!global.SEApi || !global.SEApi.hasServer() || !getCloudSession()) return;
    updateAutoSyncConfig({ pending: true });
    if (_autoSyncTimer) clearTimeout(_autoSyncTimer);
    _autoSyncTimer = setTimeout(function () {
      _autoSyncTimer = null;
      if (_suppressAutoSync) return;
      var latestCfg = getAutoSyncConfig();
      if (!latestCfg.enabled || !navigator.onLine) return;
      pushCloudSnapshot({ silent: true }).catch(function () {});
    }, typeof delayMs === 'number' ? delayMs : 2500);
  }

  function initAutoCloudSync() {
    if (_autoSyncInitialized) return;
    _autoSyncInitialized = true;
    if (global.SimStore && typeof global.SimStore.subscribe === 'function') {
      global.SimStore.subscribe(function () {
        scheduleAutoCloudSync(2500);
      });
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('online', function () {
        var cfg = getAutoSyncConfig();
        if (cfg.enabled && cfg.pending && getCloudSession() && global.SEApi && global.SEApi.hasServer()) {
          pushCloudSnapshot({ silent: true }).catch(function () {});
        }
      });
    }
  }

  initAutoCloudSync();

  global.UnifiedBridge = {
    schoolForModules: schoolForModules,
    kop: kop,
    sigBlock: sigBlock,
    printHtml: printHtml,
    ensureModuleShims: ensureModuleShims,
    syncRosterToLjk: syncRosterToLjk,
    syncLjkScoresToGradebook: syncLjkScoresToGradebook,
    mountBinLibrary: mountBinLibrary,
    mountOmrScanner: mountOmrScanner,
    getCloudSession: getCloudSession,
    loginCloudGas: loginCloudGas,
    logoutCloudGas: logoutCloudGas,
    getAutoSyncConfig: getAutoSyncConfig,
    setAutoSyncEnabled: setAutoSyncEnabled,
    exportUnifiedSnapshot: exportUnifiedSnapshot,
    applyUnifiedSnapshot: applyUnifiedSnapshot,
    pushCloudSnapshot: pushCloudSnapshot,
    pullCloudSnapshot: pullCloudSnapshot,
    initAutoCloudSync: initAutoCloudSync
  };
})(window);
