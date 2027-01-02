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
          var nw = img.naturalWidth || 128, nh = img.naturalHeight || 128;
          var sz = Math.max(nw, nh, 160), pad = 4, maxD = sz - pad * 2;
          var sc = Math.min(maxD / nw, maxD / nh);
          var dw = Math.round(nw * sc), dh = Math.round(nh * sc);
          var cv = document.createElement('canvas');
          cv.width = sz; cv.height = sz;
          cv.getContext('2d').drawImage(img, Math.round((sz - dw) / 2), Math.round((sz - dh) / 2), dw, dh);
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
    var st = (global.SimStore && global.SimStore.getState) ? global.SimStore.getState() : {};
    var lCfg = st.letterSettings || {};
    var rawCity = String(s.city || '').trim();
    var addr = String(s.address || '');
    var instLine = String(lCfg.instansiInduk || '').trim().toUpperCase();
    if (!instLine && rawCity) {
      if (/^(pemerintah|pemkab|pemkot)\b/i.test(rawCity)) instLine = rawCity.toUpperCase();
      else if (/^(kab\.?|kabupaten|kota)\b/i.test(rawCity)) instLine = ('PEMERINTAH ' + rawCity).toUpperCase();
      else if (/\b(kab\.?|kabupaten)\b/i.test(addr)) instLine = ('PEMERINTAH KABUPATEN ' + rawCity).toUpperCase();
      else if (/\bkota\b/i.test(addr)) instLine = ('PEMERINTAH KOTA ' + rawCity).toUpperCase();
      else instLine = ('PEMERINTAH ' + rawCity).toUpperCase();
    }
    var dinasLine = String(lCfg.bidangDinas || '').trim().toUpperCase();
    return '<table class="kop-t" style="width:100%;border-collapse:collapse;border:0;margin-bottom:10px"><tr>' +
      '<td style="width:76px;border:0;padding:2px 0;vertical-align:middle;text-align:center"><img src="' + esc(left) + '" alt="Logo Daerah" style="width:62px;height:62px;max-width:62px;max-height:62px;object-fit:contain;display:block;margin:0 auto"></td>' +
      '<td style="border:0;padding:0 8px;vertical-align:middle;text-align:center;line-height:1.25">' +
      (instLine ? '<div style="font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#1e293b">' + esc(instLine) + '</div>' : '') +
      (dinasLine ? '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#1e293b">' + esc(dinasLine) + '</div>' : '') +
      '<div style="font-size:15px;font-weight:800;letter-spacing:.02em;color:#0f172a">' + esc((s.school_name || 'SATUAN PENDIDIKAN').toUpperCase()) + '</div>' +
      '<div style="font-size:10px;color:#334155;margin-top:2px">' + esc(s.address || '') + (s.npsn && s.npsn !== '-' ? ' • NPSN ' + esc(s.npsn) : '') + '</div></td>' +
      '<td style="width:76px;border:0;padding:2px 0;vertical-align:middle;text-align:center"><img src="' + esc(right) + '" alt="Logo Sekolah" style="width:62px;height:62px;max-width:62px;max-height:62px;object-fit:contain;display:block;margin:0 auto"></td>' +
      '</tr><tr><td colspan="3" style="border:0;padding:4px 0 0"><div style="border-top:3px double #0f172a"></div></td></tr></table>';
  }

  function sigBlock(o) {
    o = o || {};
    var sch = o.sch || schoolForModules();
    var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var prefs = {};
    try {
      var rp = localStorage.getItem('sim_doc_sign_prefs_v1');
      if (rp) prefs = JSON.parse(rp) || {};
    } catch (e) {}
    var d = new Date();
    if (!o.dateText && prefs.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(prefs.dateIso)) {
      var pp = prefs.dateIso.split('-');
      d = new Date(Number(pp[0]), Number(pp[1]) - 1, Number(pp[2]));
    }
    var dtTxt = o.dateText || (d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear());
    var offW = o.leftOffset !== undefined ? o.leftOffset : '30mm';
    var left = o.leftLabel === null ? '' : ('<div>' + esc(o.leftLabel || 'Mengetahui,') + '</div><div>Kepala Sekolah</div><div style="height:58px"></div><div><b><u>' + esc(sch.headmaster_name || '................................') + '</u></b></div><div>NIP. ' + esc(sch.headmaster_nip || '-') + '</div>');
    var cityStr = String(o.city !== undefined ? o.city : (prefs.city !== undefined ? prefs.city : (sch.city || ''))).trim();
    var cityPref = cityStr ? (cityStr + ', ') : '';
    var right = '<div><span class="ub-sig-date" data-city="' + esc(cityPref) + '">' + esc(cityPref + dtTxt) + '</span></div><div>' + esc(o.rightLabel || 'Guru Mata Pelajaran') + '</div><div style="height:58px"></div><div><b><u>' + esc(o.name || sch.teacher_name || '................................') + '</u></b></div><div>NIP. ' + esc(o.nip || sch.teacher_nip || '-') + '</div>';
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
    var nowDt = new Date();
    var docNameClean = (global.SimStore && typeof global.SimStore.sanitizeDocFilename === 'function')
      ? global.SimStore.sanitizeDocFilename(fname || opts.title || 'Dokumen', 'Dokumen')
      : String(fname || 'Dokumen').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    var credit = (global.SEUi && global.SEUi.getCredit) ? global.SEUi.getCredit() : ('SIM Sekolah Pro by Ilyas Auliya Alqarany @' + nowDt.getFullYear());
    var leftFooter = credit + (docNameClean ? (' • ' + docNameClean) : '');
    var initDateIso = nowDt.getFullYear() + '-' + String(nowDt.getMonth() + 1).padStart(2, '0') + '-' + String(nowDt.getDate()).padStart(2, '0');
    var initTimeTag = String(nowDt.getHours()).padStart(2, '0') + '.' + String(nowDt.getMinutes()).padStart(2, '0') + ' WIB';
    function fmtIdDateIso(isoStr) {
      var p = String(isoStr || '').split('-');
      if (p.length !== 3) return isoStr;
      var m = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      return parseInt(p[2], 10) + ' ' + (m[parseInt(p[1], 10) - 1] || p[1]) + ' ' + p[0];
    }
    var origStampTxt = fmtIdDateIso(initDateIso);
    var schObjUb = schoolForModules();
    var savedUbPrefs = {};
    try {
      var rpUb = localStorage.getItem('sim_doc_sign_prefs_v1');
      if (rpUb) savedUbPrefs = JSON.parse(rpUb) || {};
    } catch (e) {}
    var initCityMatch = String(bodyHtml || '').match(/class="ub-sig-date"[^>]*data-city="([^"]*)"/i);
    var initCityVal = opts.city !== undefined ? String(opts.city).trim() : (savedUbPrefs.city !== undefined ? String(savedUbPrefs.city).trim() : (initCityMatch ? initCityMatch[1].replace(/,\s*$/, '').trim() : String(schObjUb.city || '').trim()));
    var initPickDateIso = opts.dateIso || ((savedUbPrefs.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(savedUbPrefs.dateIso)) ? savedUbPrefs.dateIso : initDateIso);
    var stamp = 'Diunduh/Dicetak: ' + origStampTxt + ', ' + initTimeTag;
    var footerHtml = '<div class="se-doc-footer" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-top:16px;padding-top:6px;border-top:1px solid #cbd5e1;font-size:8pt;color:#475569;page-break-inside:avoid;">' +
      '<span style="text-align:left;">' + esc(leftFooter) + '</span>' +
      '<span class="ub-foot-ts" style="text-align:right;white-space:nowrap;">' + esc(stamp) + '</span></div>';
    var initPaper = String(opts.paper || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4';
    var initLand = Boolean(landscape);
    var stEl = document.getElementById('pgstyle');
    if (!stEl) { stEl = document.createElement('style'); stEl.id = 'pgstyle'; document.head.appendChild(stEl); }
    var pageMarginCss = opts.fullBleedPdf ? '4mm' : '10mm';
    function applyPageCss(ppr, lnd) {
      stEl.textContent = '@page{size:' + calcPageRule(ppr, lnd) + ';margin:' + pageMarginCss + ';}';
    }
    applyPageCss(initPaper, initLand);
    if (area) {
      area.innerHTML = opts.fullBleedPdf ? bodyHtml : (bodyHtml + footerHtml);
    }
    function applyCustomPrintPlaceDate(nextCity, nextIso) {
      var cleanCity = String(nextCity !== undefined ? nextCity : initCityVal).trim();
      var nextLong = nextIso ? fmtIdDateIso(nextIso) : '....................';
      var nextPref = cleanCity ? (cleanCity + ', ') : '';
      var nextBody = String(bodyHtml || '');
      if (nextBody.indexOf('ub-sig-date') >= 0) {
        nextBody = nextBody.replace(/<span\b[^>]*class="ub-sig-date"[^>]*>[\s\S]*?<\/span>/gi, function () {
          return '<span class="ub-sig-date" data-city="' + esc(nextPref) + '">' + esc(nextPref + nextLong) + '</span>';
        });
      } else {
        var escCityRx = initCityVal ? (initCityVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ',\\s*') : '';
        if (escCityRx) {
          var fullRx = new RegExp(escCityRx + '\\d{1,2}\\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\\s+\\d{4}', 'g');
          nextBody = nextBody.replace(fullRx, nextPref + nextLong);
        } else {
          var dateRx = /\b\d{1,2}\s+(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+\d{4}\b/g;
          nextBody = nextBody.replace(dateRx, function (m) {
            return m === origStampTxt ? (nextPref + nextLong) : m;
          });
        }
      }
      try { localStorage.setItem('sim_doc_sign_prefs_v1', JSON.stringify({ city: cleanCity, dateIso: nextIso || initDateIso })); } catch (e) {}
      // Footer tetap sesuai draf awal (tanggal & jam unduh/cetak asli)
      if (area) area.innerHTML = nextBody + footerHtml;
      var prevSheet = document.getElementById('ub_prev_sheet');
      if (prevSheet) prevSheet.innerHTML = nextBody + footerHtml;
    }
    function doBrowserPrintWithTitle() {
      var prevTitle = global.document ? global.document.title : '';
      try { if (global.document && docNameClean) global.document.title = docNameClean; } catch (e) {}
      try { global.print(); } catch (e) {}
      setTimeout(function () { try { if (global.document && prevTitle) global.document.title = prevTitle; } catch (e) {} }, 600);
    }
    var modalUi = global.SEUi && global.SEUi.modal;
    if (modalUi && bodyHtml.length < 450000) {
      var modeKey = initPaper + '-' + (initLand ? 'L' : 'P');
      var previewBody = '<div class="row-wrap" style="position:sticky;top:0;z-index:20;background:var(--surface,#f8fafc);padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 4px 12px rgba(15,23,42,.12);justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">' +
        '<div class="row-wrap" style="gap:6px;align-items:center;">' +
        '<span class="hint" style="margin:0;">Kertas:</span>' +
        '<select id="ub_pg_mode" class="inp sm" style="width:auto;min-width:170px;">' +
        '<option value="A4-P"' + (modeKey === 'A4-P' ? ' selected' : '') + '>A4 Portrait (210&times;297 mm)</option>' +
        '<option value="A4-L"' + (modeKey === 'A4-L' ? ' selected' : '') + '>A4 Landscape (297&times;210 mm)</option>' +
        '<option value="F4-P"' + (modeKey === 'F4-P' ? ' selected' : '') + '>F4 Portrait (215&times;330 mm)</option>' +
        '<option value="F4-L"' + (modeKey === 'F4-L' ? ' selected' : '') + '>F4 Landscape (330&times;215 mm)</option>' +
        '</select>' +
        '<span class="hint" style="margin:0 0 0 4px;"><strong>Tempat:</strong></span>' +
        '<input id="ub_pg_city" type="text" class="inp sm" style="width:120px;" placeholder="Kota/Tempat" value="' + esc(initCityVal) + '" />' +
        '<span class="hint" style="margin:0 0 0 2px;"><strong>Tanggal:</strong></span>' +
        '<input id="ub_pg_date" type="date" class="inp sm" style="width:auto;" value="' + esc(initPickDateIso) + '" />' +
        '<button type="button" class="btn sm" id="ub_pg_today">Hari Ini</button></div>' +
        '<button type="button" class="btn btn-p sm" id="ub_do_print">Cetak / Simpan PDF via Browser</button></div>' +
        '<div id="ub_prev_sheet" style="max-height:68vh;overflow:auto;background:#fff;color:#000;padding:14px;border-radius:10px;border:1px solid #cbd5e1;">' + bodyHtml + footerHtml + '</div>';
      var handle = modalUi({
        title: 'Pratinjau Cetak — ' + (fname || 'Dokumen'),
        wide: true,
        noFooter: true,
        body: previewBody,
        onOpen: function (root) {
          var sel = root.querySelector('#ub_pg_mode');
          var cityInp = root.querySelector('#ub_pg_city');
          var dtInp = root.querySelector('#ub_pg_date');
          var todayBtn = root.querySelector('#ub_pg_today');
          var sheet = root.querySelector('#ub_prev_sheet');
          var syncUbSig = function () { applyCustomPrintPlaceDate(cityInp ? cityInp.value : initCityVal, dtInp ? dtInp.value : initPickDateIso); };
          if (cityInp) { cityInp.oninput = syncUbSig; cityInp.onchange = syncUbSig; }
          if (dtInp) { dtInp.oninput = syncUbSig; dtInp.onchange = syncUbSig; }
          if (todayBtn) { todayBtn.onclick = function () { if (dtInp) { dtInp.value = initDateIso; syncUbSig(); } }; }
          if (initPickDateIso !== initDateIso || (savedUbPrefs.city !== undefined && savedUbPrefs.city !== (initCityMatch ? initCityMatch[1].replace(/,\s*$/, '').trim() : ''))) {
            syncUbSig();
          }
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
              setTimeout(doBrowserPrintWithTitle, 120);
            };
          }
        }
      });
    } else {
      setTimeout(doBrowserPrintWithTitle, 120);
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
      canDeletePerangkat: function () {
        var S = global.SimStore;
        return S && typeof S.canRole === 'function' ? Boolean(S.canRole('deletePerangkat')) : true;
      },
      canResetDelete: function () {
        var S = global.SimStore;
        return S && typeof S.canRole === 'function' ? Boolean(S.canRole('resetOrDeletePerangkat')) : false;
      },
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
  var SYNC_CFG_KEY = 'se26_pro_sync_cfg_v1';
  var _autoSyncTimer = null;
  var _autoPullTimer = null;
  var _lastPullCheckMs = 0;
  var _pullInFlight = null;
  var _lastDeferredNotifyRev = 0;
  var _suppressAutoSync = false;

  function isDataSaverActive() {
    try {
      var conn = global.navigator && (global.navigator.connection || global.navigator.mozConnection || global.navigator.webkitConnection);
      if (!conn) return false;
      if (conn.saveData) return true;
      var eff = String(conn.effectiveType || '').toLowerCase();
      return eff === 'slow-2g' || eff === '2g' || eff === '3g';
    } catch (e) {
      return false;
    }
  }

  function getAdaptivePullIntervalMs() {
    return isDataSaverActive() ? 90000 : 25000;
  }

  function notifyDeferredPull(meta) {
    if (!meta || !meta.remoteRev) return;
    var rev = Number(meta.remoteRev || 0);
    if (rev > 0 && rev === _lastDeferredNotifyRev) return;
    _lastDeferredNotifyRev = rev;
    if (typeof global.SimAppOnCloudSyncDeferred === 'function') {
      try { global.SimAppOnCloudSyncDeferred(meta); } catch (e) {}
    }
  }
  var _autoSyncInitialized = false;
  var MASTER_FIELDS = [
    'accentTheme', 'kktpThreshold', 'weights', 'staff', 'students',
    'wakaBell', 'wakaSchedule', 'wakaLoads', 'wakaUnavailabilities',
    'substitutes', 'wakaConfig', 'letterSettings', 'tatibConfig', 'announcements', 'agendas', 'partnerLinks', 'archives', 'effectiveWeeks',
    'questions', 'authorityPolicy', 'kepsekApprovals',
    'yearVault', 'periodVault', 'periodOrder', 'activePeriod', 'archivePolicy',
    'alumni', 'bellConfig'
  ];
  var OP_COLLECTION_FIELDS = [
    'documents', 'attendance', 'staffAttendance', 'leaveRequests', 'habits',
    'formativeSessions', 'grades', 'ljkSessions', 'bkPoints',
    'anecdotes', 'dispositions', 'outgoingLetters', 'financeEntries', 'sarpras', 'journals'
  ];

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

  function getSyncConfig() {
    var obj = safeJsonParse(safeLsGet(SYNC_CFG_KEY), null) || {};
    return {
      syncKey: String(obj.syncKey || '').trim(),
      scope: String(obj.scope || 'simpro_default').trim() || 'simpro_default',
      autoPull: obj.autoPull !== false,
      masterLocked: Boolean(obj.masterLocked),
      remoteRev: Number(obj.remoteRev || 0),
      remoteUpdatedAt: String(obj.remoteUpdatedAt || ''),
      remoteUpdatedBy: String(obj.remoteUpdatedBy || ''),
      lastPullAt: String(obj.lastPullAt || ''),
      myStaffId: String(obj.myStaffId || ''),
      myName: String(obj.myName || ''),
      myNip: String(obj.myNip || ''),
      masterSchoolSnap: (obj.masterSchoolSnap && typeof obj.masterSchoolSnap === 'object') ? obj.masterSchoolSnap : null,
      dirtyCols: (obj.dirtyCols && typeof obj.dirtyCols === 'object') ? obj.dirtyCols : {},
      clientId: String(obj.clientId || ''),
      lastPullError: String(obj.lastPullError || '')
    };
  }

  function updateSyncConfig(patch) {
    var cur = getSyncConfig();
    var next = Object.assign({}, cur, patch || {});
    if (!next.clientId) {
      next.clientId = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    }
    safeLsSet(SYNC_CFG_KEY, JSON.stringify(next));
    return next;
  }

  function getSyncKey() {
    return getSyncConfig().syncKey;
  }

  function setSyncKey(key, opts) {
    opts = opts || {};
    var clean = String(key || '').trim();
    var patch = { syncKey: clean };
    if (opts.scope) patch.scope = String(opts.scope).trim() || 'simpro_default';
    if (opts.autoPull !== undefined) patch.autoPull = Boolean(opts.autoPull);
    if (opts.resetRev) {
      patch.remoteRev = 0;
      patch.remoteUpdatedAt = '';
    }
    return updateSyncConfig(patch);
  }

  var _pendingInviteNav = null;

  function roleDefaultLanding(role) {
    if (role === 'KEPALA_SEKOLAH') return { ws: 'governance', sub: 'otoritas' };
    if (role === 'TAS') return { ws: 'tu_ops', sub: 'surat' };
    if (role === 'SISWA_ORTU') return { ws: 'governance', sub: 'ortu' };
    if (role === 'GURU') return { ws: 'rpp', sub: 'editor' };
    return null;
  }

  function consumePendingInviteNav() {
    var out = _pendingInviteNav;
    _pendingInviteNav = null;
    return out;
  }

  function absorbSyncFromUrl() {
    try {
      var loc = global.location;
      if (!loc) return { absorbed: false };
      var sp = new global.URLSearchParams(loc.search || '');
      if (!sp.toString() && loc.hash && loc.hash.indexOf('?') >= 0) {
        sp = new global.URLSearchParams(loc.hash.split('?')[1] || '');
      }
      var gasParam = (sp.get('gas') || '').trim();
      var syncParam = (sp.get('sync') || sp.get('synckey') || '').trim();
      var scopeParam = (sp.get('scope') || '').trim();
      var roleParam = (sp.get('role') || '').trim().toUpperCase();
      var wsParam = (sp.get('ws') || '').trim();
      var subParam = (sp.get('sub') || '').trim();
      var tidParam = (sp.get('tid') || '').trim();
      var touched = false;

      if (gasParam && global.SEApi && typeof global.SEApi.setGasUrl === 'function') {
        try { global.SEApi.setGasUrl(gasParam); touched = true; } catch (e) {}
      }
      if (syncParam || scopeParam || roleParam || tidParam) {
        var patch = {};
        if (syncParam) {
          patch.syncKey = syncParam;
          patch.autoPull = true;
          patch.remoteRev = 0;
          patch.remoteUpdatedAt = '';
        }
        if (scopeParam) patch.scope = scopeParam;
        if (tidParam) patch.myStaffId = tidParam;
        if (roleParam && ['GURU', 'TAS', 'KEPALA_SEKOLAH', 'SISWA_ORTU'].indexOf(roleParam) >= 0) {
          patch.masterLocked = true;
        }
        updateSyncConfig(patch);
        if (tidParam && global.SimStore) applyTeacherIdFromInvite(tidParam);
        touched = true;
      }
      if (roleParam && ['GURU', 'TAS', 'KEPALA_SEKOLAH', 'SISWA_ORTU'].indexOf(roleParam) >= 0 && global.SimStore) {
        var pKey = global.SimStore.PORTAL_KEY;
        var pState = safeJsonParse(safeLsGet(pKey), { activeRole: 'GURU', pins: {} }) || { activeRole: 'GURU', pins: {} };
        pState.activeRole = roleParam;
        safeLsSet(pKey, JSON.stringify(pState));
        touched = true;
      }
      if (wsParam) {
        _pendingInviteNav = { ws: wsParam, sub: subParam || null, role: roleParam || null, tid: tidParam || null };
        touched = true;
      } else if (roleParam && ['GURU', 'TAS', 'KEPALA_SEKOLAH', 'SISWA_ORTU'].indexOf(roleParam) >= 0) {
        var defNav = roleDefaultLanding(roleParam);
        if (defNav) _pendingInviteNav = Object.assign({ role: roleParam, tid: tidParam || null }, defNav);
      } else if (tidParam) {
        _pendingInviteNav = { ws: 'rpp', sub: 'editor', tid: tidParam };
      }

      if (touched && global.history && typeof global.history.replaceState === 'function' && /^https?:/i.test(loc.protocol || '')) {
        ['gas', 'sync', 'synckey', 'scope', 'role', 'ws', 'sub', 'tid'].forEach(function (k) { sp.delete(k); });
        var qStr = sp.toString();
        var cleanUrl = loc.pathname + (qStr ? ('?' + qStr) : '') + (loc.hash || '');
        try { global.history.replaceState(null, '', cleanUrl); } catch (e) {}
      }
      return { absorbed: touched, hasInvite: Boolean(syncParam || gasParam), role: roleParam || '', nav: _pendingInviteNav };
    } catch (e) {
      return { absorbed: false };
    }
  }

  function getCloudSession() {
    var curUrl = currentGasScopeUrl();
    var obj = safeJsonParse(safeLsGet(CLOUD_SESSION_KEY), null);
    if (obj && obj.token) {
      if (curUrl && obj.gasUrl && obj.gasUrl !== curUrl) return null;
      return obj;
    }
    var cloudTok = safeLsGet('se26_token_staff');
    if (cloudTok && global.SEApi && global.SEApi.hasServer()) {
      return { token: String(cloudTok), user: { name: 'Staf Cloud', role: 'GURU' }, gasUrl: curUrl, adoptedFromCloud: true };
    }
    return null;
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
      userExplicitOff: Boolean(cfg.userExplicitOff),
      pending: Boolean(cfg.pending),
      syncNative: cfg.syncNative !== false,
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

  function setAutoSyncEnabled(on, opts) {
    opts = opts || {};
    var nextOn = Boolean(on);
    var cfg = updateAutoSyncConfig({
      enabled: nextOn,
      userExplicitOff: !nextOn && opts.explicit !== false
    });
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
      var stored = saveCloudSession({ token: data.token, user: data.user || { name: u, role: 'GURU' } });
      var syncCfg = getAutoSyncConfig();
      if (!syncCfg.userExplicitOff) {
        updateAutoSyncConfig({ enabled: true, lastError: '' });
      }
      if (stored.user && stored.user.role === 'ADMIN') {
        fetchAdminSyncKeyInfo().catch(function () {});
      }
      return stored;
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

  function getLocalPortalState() {
    var S = global.SimStore;
    if (!S) return { activeRole: 'GURU', pins: {} };
    var p = safeJsonParse(safeLsGet(S.PORTAL_KEY), { activeRole: 'GURU', pins: {} });
    if (!p || typeof p !== 'object') p = { activeRole: 'GURU', pins: {} };
    if (!p.pins || typeof p.pins !== 'object') p.pins = {};
    return p;
  }

  function setLocalPortalPins(pinsObj) {
    var S = global.SimStore;
    if (!S || !pinsObj || typeof pinsObj !== 'object') return;
    var cur = getLocalPortalState();
    cur.pins = Object.assign({}, pinsObj);
    safeLsSet(S.PORTAL_KEY, JSON.stringify(cur));
  }

  function setMyTeacherIdentity(staffOrObj) {
    var S = global.SimStore;
    var sc = getSyncConfig();
    if (!staffOrObj) {
      updateSyncConfig({ myStaffId: '', myName: '', myNip: '', myPhone: '', myPhoneUpdatedAt: '' });
      return null;
    }
    var myId = String(staffOrObj.id || staffOrObj.staffId || '');
    var myName = String(staffOrObj.name || staffOrObj.myName || '').trim();
    var myNip = String(staffOrObj.nip || staffOrObj.myNip || '').trim();
    var myPhone = String(staffOrObj.phone || staffOrObj.myPhone || '').trim();
    var myPhoneAt = String(staffOrObj.phoneUpdatedAt || staffOrObj.myPhoneUpdatedAt || '').trim();
    var patch = { myStaffId: myId, myName: myName, myNip: myNip };
    if (myPhone) patch.myPhone = myPhone;
    if (myPhoneAt) patch.myPhoneUpdatedAt = myPhoneAt;
    updateSyncConfig(patch);
    if (S && myName) {
      _suppressAutoSync = true;
      try {
        S.mutate(function (s) {
          s.school.teacherName = myName;
          s.school.teacherNip = myNip || s.school.teacherNip || '-';
          if (myPhone) s.school.teacherPhone = myPhone;
          if (myPhoneAt) s.school.teacherPhoneUpdatedAt = myPhoneAt;
        });
      } finally {
        _suppressAutoSync = false;
      }
      if (typeof global.SimAppRefreshIdentity === 'function') global.SimAppRefreshIdentity();
    }
    return { staffId: myId, name: myName, nip: myNip, phone: myPhone, phoneUpdatedAt: myPhoneAt, prev: sc.myName };
  }

  function getMyTeacherIdentity() {
    var cfg = getSyncConfig();
    return (cfg.myName || cfg.myStaffId) ? { staffId: cfg.myStaffId, name: cfg.myName, nip: cfg.myNip, phone: cfg.myPhone || '', phoneUpdatedAt: cfg.myPhoneUpdatedAt || '' } : null;
  }

  function applyTeacherIdFromInvite(tid) {
    if (!tid || !global.SimStore) return null;
    var staffList = (global.SimStore.getState && global.SimStore.getState().staff) || [];
    var matched = staffList.find(function (m) { return m && m.id === tid; });
    if (matched) return setMyTeacherIdentity(matched);
    updateSyncConfig({ myStaffId: String(tid) });
    return { staffId: String(tid), name: '', nip: '' };
  }

  function isMasterLockedOnThisDevice() {
    var cfg = getSyncConfig();
    var role = global.SimStore ? global.SimStore.getActiveRole() : 'GURU';
    var sess = getCloudSession();
    if (role === 'ADMIN') return false;
    if (sess && sess.user && sess.user.role === 'ADMIN') return false;
    return Boolean(cfg.masterLocked && (cfg.syncKey || sess || cfg.remoteRev > 0));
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
    var portal = getLocalPortalState();
    var syncCfg = getSyncConfig();
    var sess = getCloudSession();
    var pubRole = (sess && sess.user && sess.user.role) || S.getActiveRole();
    var isAdminPublisher = (pubRole === 'ADMIN');
    var exportData = Object.assign({}, baseBackup.data || st);
    if (!isAdminPublisher && syncCfg.masterSchoolSnap && typeof syncCfg.masterSchoolSnap === 'object') {
      exportData.school = Object.assign({}, syncCfg.masterSchoolSnap);
    }
    var customLetterTpls = safeJsonParse(safeLsGet(S.CUSTOM_LETTER_TPL_KEY || 'simsekolah_custom_letter_templates_v1'), []);
    if (!Array.isArray(customLetterTpls)) customLetterTpls = [];
    var mitraGal = safeJsonParse(safeLsGet('sim_mitra_gallery_v1'), []);
    if (!Array.isArray(mitraGal)) mitraGal = [];
    mitraGal = mitraGal.filter(function (g) { return g && g.photo && /^data:image\//i.test(g.photo); }).slice(0, 6);
    var teacherPhotoVal = safeLsGet(S.PHOTO_KEY);
    var mitraShowcase = {
      showInMitra: safeLsGet('sim_photo_in_mitra_v1') !== '0',
      showLabel: safeLsGet('sim_mitra_show_label_v1') !== '0',
      frameTheme: (function () { var ft = String(safeLsGet('sim_mitra_frame_theme_v1') || 'gold'); return (ft === 'cyan' || ft === 'merdeka') ? ft : 'gold'; })(),
      teacherPhoto: (teacherPhotoVal && /^data:image\//i.test(teacherPhotoVal)) ? teacherPhotoVal : '',
      teacherName: String((st.school && st.school.teacherName) || ''),
      gallery: mitraGal,
      updatedAt: Date.now()
    };
    return {
      format: 'SIM_SEKOLAH_PRO_CLOUD_V2',
      version: '3.43.0',
      savedAt: new Date().toISOString(),
      rev: syncCfg.remoteRev || 0,
      data: exportData,
      agendas: baseBackup.agendas || [],
      customLetterTemplates: customLetterTpls,
      logos: isAdminPublisher ? logos : {},
      mitraShowcase: isAdminPublisher ? mitraShowcase : null,
      dlBackup: dlBackup,
      portalPins: isAdminPublisher ? (portal.pins || {}) : {},
      syncPolicy: {
        masterLockedForNonAdmin: isAdminPublisher ? Boolean(syncCfg.masterLocked) : true,
        publisherRole: pubRole,
        publisherName: (sess && sess.user && sess.user.name) || (st.school && st.school.teacherName) || 'Admin',
        clientId: syncCfg.clientId || ''
      },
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

  function mergeByIdUnion(remoteArr, localArr) {
    var out = [];
    var seen = {};
    (Array.isArray(remoteArr) ? remoteArr : []).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var k = String(it.id || '');
      if (k) seen[k] = out.length;
      out.push(it);
    });
    (Array.isArray(localArr) ? localArr : []).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var k = String(it.id || '');
      if (k && seen[k] !== undefined) {
        var rItem = out[seen[k]];
        var rTs = String((rItem && (rItem.updatedAt || rItem.createdAt || rItem.date)) || '');
        var lTs = String(it.updatedAt || it.createdAt || it.date || '');
        if (lTs && rTs && lTs > rTs) out[seen[k]] = it;
      } else {
        out.push(it);
      }
    });
    return out;
  }

  function isDeviceFreshEmpty(st) {
    if (!st || !st.school) return true;
    return !String(st.school.schoolName || '').trim() &&
      (!st.students || !st.students.length) &&
      (!st.staff || !st.staff.length) &&
      (!st.grades || !st.grades.length) &&
      (!st.journals || !st.journals.length) &&
      (!st.ljkSessions || !st.ljkSessions.length) &&
      (!st.documents || !st.documents.length);
  }

  function cascadeStudentsEverywhere(S) {
    if (!S) return;
    var st = S.getState();
    (st.students || []).forEach(function (stu) {
      if (stu && stu.id && typeof S.updateStudentCascade === 'function') {
        S.updateStudentCascade(stu.id, stu);
      }
    });
    if (typeof S.syncStudentsToModules === 'function') S.syncStudentsToModules();
  }

  function mergeNativeMasterStudents(targetStudents, nativeStudents) {
    var list = Array.isArray(targetStudents) ? targetStudents.slice() : [];
    var idxById = {}, idxByNis = {};
    list.forEach(function (x, i) {
      if (!x) return;
      if (x.id) idxById[String(x.id)] = i;
      var nis = String(x.nis || '').trim();
      if (nis) idxByNis[nis] = i;
    });
    (Array.isArray(nativeStudents) ? nativeStudents : []).forEach(function (ns) {
      if (!ns || !ns.name) return;
      var nNis = String(ns.nis || '').trim();
      var hit = (ns.id && idxById[String(ns.id)] !== undefined) ? idxById[String(ns.id)] : (nNis && idxByNis[nNis] !== undefined ? idxByNis[nNis] : -1);
      if (hit >= 0) {
        list[hit] = Object.assign({}, list[hit], {
          name: ns.name,
          nis: ns.nis || list[hit].nis || '',
          nisn: ns.nisn || list[hit].nisn || '',
          className: ns.className || list[hit].className || 'VII-A',
          gender: ns.gender || list[hit].gender || 'L',
          parentPhone: ns.parentPhone || list[hit].parentPhone || '',
          parentPhoneUpdatedAt: list[hit].parentPhoneUpdatedAt || ns.parentPhoneUpdatedAt || '',
          faceEnrolled: Boolean(list[hit].faceEnrolled || list[hit].faceTemplateHash || ns.faceEnrolled),
          faceEnrolledAt: list[hit].faceEnrolledAt || ns.faceEnrolledAt || '',
          faceTemplateHash: list[hit].faceTemplateHash || ns.faceTemplateHash || '',
          status: ns.status || list[hit].status || 'Aktif'
        });
      } else {
        idxById[String(ns.id)] = list.length;
        if (nNis) idxByNis[nNis] = list.length;
        list.push(ns);
      }
    });
    return list;
  }

  function applyUnifiedSnapshot(rawSnap, opts) {
    opts = opts || {};
    var S = global.SimStore;
    if (!S) throw new Error('SimStore belum siap.');
    var snap = typeof rawSnap === 'string' ? JSON.parse(rawSnap) : rawSnap;
    if (!snap || typeof snap !== 'object' || (!snap.data && !snap.school)) {
      throw new Error('Data snapshot dari Cloud GAS tidak valid.');
    }
    var srcData = snap.data || snap;
    var nat = opts.nativeMaster && typeof opts.nativeMaster === 'object' ? opts.nativeMaster : null;
    if (nat) {
      srcData = Object.assign({}, srcData);
      if (nat.school && typeof nat.school === 'object') {
        var mergedSch = Object.assign({}, srcData.school || {});
        ['schoolName', 'npsn', 'address', 'schoolCity', 'principalName', 'principalNip', 'academicYear', 'semester'].forEach(function (k) {
          if (nat.school[k]) mergedSch[k] = nat.school[k];
        });
        srcData.school = mergedSch;
      }
      if (Array.isArray(nat.students) && nat.students.length) {
        srcData.students = mergeNativeMasterStudents(srcData.students, nat.students);
      }
      if (Array.isArray(nat.classesList) && nat.classesList.length) {
        var wb = Object.assign({}, srcData.wakaBell || {});
        wb.classesList = Array.from(new Set([].concat(wb.classesList || [], nat.classesList))).filter(Boolean);
        srcData.wakaBell = wb;
      }
    }
    var curState = S.getState();
    var beforeCounts = {
      students: Array.isArray(curState.students) ? curState.students.length : 0,
      staff: Array.isArray(curState.staff) ? curState.staff.length : 0,
      schedule: Array.isArray(curState.wakaSchedule) ? curState.wakaSchedule.length : 0,
      agendas: (safeJsonParse(safeLsGet(S.AGENDA_KEY), []) || []).length,
      templates: (safeJsonParse(safeLsGet(S.CUSTOM_LETTER_TPL_KEY || 'simsekolah_custom_letter_templates_v1'), []) || []).length
    };
    var syncCfg = getSyncConfig();
    var useSmart = opts.mode === 'smart' && !isDeviceFreshEmpty(curState);
    var localRole = S.getActiveRole();
    var sess = getCloudSession();
    var isAdminDevice = (localRole === 'ADMIN') || (sess && sess.user && sess.user.role === 'ADMIN');

    _suppressAutoSync = true;
    global._simApplyingCloudPull = true;
    global.UnifiedBridge._suppressExternal = true;
    try {
      if (useSmart) {
        var dirty = syncCfg.dirtyCols || {};
        var curPeriodKey = (typeof S.makePeriodKey === 'function') ? S.makePeriodKey((curState.viewPeriod && curState.viewPeriod.academicYear) || curState.school.academicYear, (curState.viewPeriod && curState.viewPeriod.semester) || curState.school.semester) : '';
        var curActiveKey = (typeof S.makePeriodKey === 'function') ? S.makePeriodKey((curState.activePeriod && curState.activePeriod.academicYear) || curState.school.academicYear, (curState.activePeriod && curState.activePeriod.semester) || curState.school.semester) : '';
        var remoteActiveKey = (typeof S.makePeriodKey === 'function' && srcData.activePeriod) ? S.makePeriodKey(srcData.activePeriod.academicYear, srcData.activePeriod.semester) : ((typeof S.makePeriodKey === 'function' && srcData.school) ? S.makePeriodKey(srcData.school.academicYear, srcData.school.semester) : '');
        var wasInspectingArchive = Boolean(curPeriodKey && curActiveKey && curPeriodKey !== curActiveKey && remoteActiveKey && curPeriodKey !== remoteActiveKey);
        S.mutate(function (s) {
          if (srcData.school && typeof srcData.school === 'object') {
            var nextSchool = Object.assign({}, s.school, srcData.school);
            if (!isAdminDevice && (syncCfg.myName || syncCfg.myStaffId)) {
              var matchedSelf = (Array.isArray(srcData.staff) ? srcData.staff : []).find(function (m) {
                return (syncCfg.myStaffId && m.id === syncCfg.myStaffId) ||
                  (syncCfg.myName && String(m.name || '').trim().toLowerCase() === syncCfg.myName.trim().toLowerCase());
              });
              nextSchool.teacherName = matchedSelf ? matchedSelf.name : (syncCfg.myName || nextSchool.teacherName);
              nextSchool.teacherNip = matchedSelf ? (matchedSelf.nip || '-') : (syncCfg.myNip || '-');
              nextSchool.teacherPhone = (matchedSelf && matchedSelf.phone) || syncCfg.myPhone || s.school.teacherPhone || '';
              nextSchool.teacherPhoneUpdatedAt = (matchedSelf && matchedSelf.phoneUpdatedAt) || syncCfg.myPhoneUpdatedAt || s.school.teacherPhoneUpdatedAt || '';
              if (matchedSelf) updateSyncConfig({ myStaffId: matchedSelf.id, myName: matchedSelf.name, myNip: matchedSelf.nip || '', myPhone: matchedSelf.phone || '', myPhoneUpdatedAt: matchedSelf.phoneUpdatedAt || '' });
            }
            if (wasInspectingArchive && s.viewPeriod) {
              nextSchool.academicYear = s.viewPeriod.academicYear;
              nextSchool.semester = s.viewPeriod.semester;
            }
            s.school = nextSchool;
          }
          MASTER_FIELDS.forEach(function (k) {
            if (srcData[k] !== undefined) {
              if (wasInspectingArchive && ['students', 'wakaBell', 'wakaSchedule', 'wakaLoads', 'wakaUnavailabilities', 'substitutes', 'wakaConfig', 'questions', 'announcements', 'effectiveWeeks', 'kepsekApprovals'].indexOf(k) >= 0) {
                return;
              }
              s[k] = srcData[k];
            }
          });
          if (!wasInspectingArchive && srcData.school && typeof S.makePeriodKey === 'function') {
            var nextActAy = S.normalizeAcademicYear((srcData.activePeriod && srcData.activePeriod.academicYear) || srcData.school.academicYear);
            var nextActSem = S.normalizeSemester((srcData.activePeriod && srcData.activePeriod.semester) || srcData.school.semester);
            s.activePeriod = { academicYear: nextActAy, semester: nextActSem };
            s.viewPeriod = { academicYear: nextActAy, semester: nextActSem };
            s.school.academicYear = nextActAy;
            s.school.semester = nextActSem;
          }
          if (srcData.outgoingMailSeq !== undefined && !wasInspectingArchive) {
            s.outgoingMailSeq = Math.max(Number(s.outgoingMailSeq || 1), Number(srcData.outgoingMailSeq || 1));
          }
          OP_COLLECTION_FIELDS.forEach(function (k) {
            if (srcData[k] === undefined || wasInspectingArchive) return;
            if (!isAdminDevice && dirty[k]) {
              s[k] = mergeByIdUnion(srcData[k], s[k]);
            } else {
              s[k] = srcData[k];
            }
          });
          if (typeof S.bindScheduleTeacherRefs === 'function') S.bindScheduleTeacherRefs(s);
          cascadeStudentsEverywhere(S);
        });
        if (Array.isArray(snap.agendas)) {
          safeLsSet(S.AGENDA_KEY, JSON.stringify(snap.agendas));
        }
      } else {
        var prevMyId = syncCfg.myStaffId;
        var prevMyName = syncCfg.myName;
        var prevMyNip = syncCfg.myNip;
        var mergedSnapForImport = Object.assign({}, snap, { data: srcData });
        var payloadText = JSON.stringify({ data: mergedSnapForImport.data, agendas: mergedSnapForImport.agendas || [] });
        S.importAllJson(payloadText);
        S.mutate(function () { cascadeStudentsEverywhere(S); });
        if (!isAdminDevice && (prevMyName || prevMyId) && opts.keepMyIdentity !== false) {
          var matchedImport = (Array.isArray(srcData.staff) ? srcData.staff : []).find(function (m) {
            return (prevMyId && m.id === prevMyId) || (prevMyName && String(m.name || '').trim().toLowerCase() === prevMyName.trim().toLowerCase());
          });
          if (matchedImport) setMyTeacherIdentity(matchedImport);
          else if (prevMyName) setMyTeacherIdentity({ staffId: prevMyId, name: prevMyName, nip: prevMyNip });
        }
      }

      if (snap.logos && typeof snap.logos === 'object') {
        if (snap.logos.school && /^data:image\//i.test(snap.logos.school)) safeLsSet(S.SCHOOL_LOGO_KEY, snap.logos.school);
        else if (snap.logos.school === undefined && !nat) safeLsSet(S.SCHOOL_LOGO_KEY, null);
        if (snap.logos.kab && /^data:image\//i.test(snap.logos.kab)) safeLsSet(S.SCHOOL_KAB_LOGO_KEY, snap.logos.kab);
        else if (snap.logos.kab === undefined && !nat) safeLsSet(S.SCHOOL_KAB_LOGO_KEY, null);
      }
      if (snap.mitraShowcase && typeof snap.mitraShowcase === 'object') {
        var ms = snap.mitraShowcase;
        if (ms.showInMitra !== undefined) safeLsSet('sim_photo_in_mitra_v1', ms.showInMitra ? '1' : '0');
        if (ms.showLabel !== undefined) safeLsSet('sim_mitra_show_label_v1', ms.showLabel ? '1' : '0');
        if (ms.frameTheme === 'gold' || ms.frameTheme === 'cyan' || ms.frameTheme === 'merdeka') safeLsSet('sim_mitra_frame_theme_v1', ms.frameTheme);
        if (Array.isArray(ms.gallery)) {
          var cleanGal = ms.gallery.filter(function (g) { return g && g.photo && /^data:image\//i.test(g.photo); }).slice(0, 6);
          safeLsSet('sim_mitra_gallery_v1', JSON.stringify(cleanGal));
        }
        if (isAdminDevice || !safeLsGet(S.PHOTO_KEY)) {
          if (ms.teacherPhoto && /^data:image\//i.test(ms.teacherPhoto)) safeLsSet(S.PHOTO_KEY, ms.teacherPhoto);
        }
        if (typeof global.SimRefreshMitraShowcase === 'function') {
          try { global.SimRefreshMitraShowcase(true); } catch (e) {}
        }
      }

      if (snap.dlBackup && global.BinDeepLearningModule && typeof global.BinDeepLearningModule.importScopeBackup === 'function') {
        global.BinDeepLearningModule.importScopeBackup('simpro_default', JSON.stringify(snap.dlBackup));
      }

      if (snap.portalPins && typeof snap.portalPins === 'object') {
        setLocalPortalPins(snap.portalPins);
      }

      if (Array.isArray(snap.customLetterTemplates)) {
        var tplKey = S.CUSTOM_LETTER_TPL_KEY || 'simsekolah_custom_letter_templates_v1';
        var curTpls = safeJsonParse(safeLsGet(tplKey), []);
        var mergedTpls = isAdminDevice ? mergeByIdUnion(snap.customLetterTemplates, curTpls) : mergeByIdUnion(snap.customLetterTemplates, curTpls);
        safeLsSet(tplKey, JSON.stringify(mergedTpls));
      }

      var afterSt = S.getState();
      var syncDiff = {
        at: new Date().toISOString(),
        students: (Array.isArray(afterSt.students) ? afterSt.students.length : 0) - beforeCounts.students,
        staff: (Array.isArray(afterSt.staff) ? afterSt.staff.length : 0) - beforeCounts.staff,
        schedule: (Array.isArray(afterSt.wakaSchedule) ? afterSt.wakaSchedule.length : 0) - beforeCounts.schedule,
        agendas: (safeJsonParse(safeLsGet(S.AGENDA_KEY), []) || []).length - beforeCounts.agendas,
        templates: (safeJsonParse(safeLsGet(S.CUSTOM_LETTER_TPL_KEY || 'simsekolah_custom_letter_templates_v1'), []) || []).length - beforeCounts.templates
      };
      if (typeof S.updateSecurityMeta === 'function') S.updateSecurityMeta({ lastSyncDiff: syncDiff });

      if (srcData.accentTheme && global.document && global.document.documentElement) {
        global.document.documentElement.setAttribute('data-accent', srcData.accentTheme);
      }

      var policy = snap.syncPolicy || {};
      var nextRev = Number(opts.remoteRev || snap.rev || (snap.meta && snap.meta.rev) || syncCfg.remoteRev || 0);
      var nextMasterLock = !isAdminDevice
        ? (policy.masterLockedForNonAdmin !== undefined ? Boolean(policy.masterLockedForNonAdmin) : true)
        : (policy.masterLockedForNonAdmin !== undefined ? Boolean(policy.masterLockedForNonAdmin) : syncCfg.masterLocked);
      updateSyncConfig({
        masterLocked: nextMasterLock,
        masterSchoolSnap: (srcData.school && typeof srcData.school === 'object') ? Object.assign({}, srcData.school) : syncCfg.masterSchoolSnap,
        remoteRev: nextRev,
        remoteUpdatedAt: String(opts.updatedAt || snap.savedAt || ''),
        remoteUpdatedBy: String(opts.updatedBy || policy.publisherName || ''),
        lastPullAt: new Date().toISOString(),
        lastPullError: ''
      });
      updateAutoSyncConfig({ lastRestoreAt: new Date().toISOString(), pending: false, lastError: '' });

      if (global.LjkModule) {
        setTimeout(function () { try { syncRosterToLjk(); } catch (e) {} }, 40);
      }
      if (typeof global.SimAppRefreshIdentity === 'function') global.SimAppRefreshIdentity();
      if (typeof global.SimAppOnCloudSyncApplied === 'function') {
        global.SimAppOnCloudSyncApplied({
          rev: nextRev,
          updatedAt: String(opts.updatedAt || snap.savedAt || ''),
          updatedBy: String(opts.updatedBy || policy.publisherName || ''),
          schoolName: (srcData.school && srcData.school.schoolName) || (snap.summary && snap.summary.schoolName) || '',
          diff: syncDiff
        });
      }
    } finally {
      _suppressAutoSync = false;
      global._simApplyingCloudPull = false;
      global.UnifiedBridge._suppressExternal = false;
    }
    return snap.summary || {};
  }

  function fetchAdminSyncKeyInfo(opts) {
    opts = opts || {};
    if (!global.SEApi || !global.SEApi.hasServer()) return Promise.reject(new Error('URL Server GAS belum terhubung.'));
    var sess = getCloudSession();
    if (!sess || !sess.token) return Promise.reject(new Error('Login akun Admin GAS terlebih dahulu.'));
    var syncCfg = getSyncConfig();
    return global.SEApi.call(sess.token, 'simSyncKeyInfo', { scope: opts.scope || syncCfg.scope }).then(function (res) {
      if (res && res.syncKey) {
        updateSyncConfig({ syncKey: res.syncKey, scope: res.scope || syncCfg.scope, remoteRev: Number(res.rev || syncCfg.remoteRev || 0) });
      }
      return res;
    });
  }

  function rotateAdminSyncKey(opts) {
    opts = opts || {};
    if (!global.SEApi || !global.SEApi.hasServer()) return Promise.reject(new Error('URL Server GAS belum terhubung.'));
    var sess = getCloudSession();
    if (!sess || !sess.token) return Promise.reject(new Error('Login akun Admin GAS terlebih dahulu.'));
    var syncCfg = getSyncConfig();
    return global.SEApi.call(sess.token, 'simSyncRotateKey', { scope: opts.scope || syncCfg.scope }).then(function (res) {
      if (res && res.syncKey) {
        updateSyncConfig({ syncKey: res.syncKey });
        if (global.SimStore && typeof global.SimStore.updateSecurityMeta === 'function') {
          global.SimStore.updateSecurityMeta({ syncKeyCreatedAt: new Date().toISOString() });
        }
      }
      return res;
    });
  }

  function pushMasterToNativeSheets(opts) {
    opts = opts || {};
    if (!global.SEApi || !global.SEApi.hasServer()) return Promise.reject(new Error('URL Server GAS belum terhubung.'));
    var sess = getCloudSession();
    if (!sess || !sess.token) return Promise.reject(new Error('Login akun Admin GAS terlebih dahulu.'));
    var syncCfg = getSyncConfig();
    var snap = exportUnifiedSnapshot();
    return global.SEApi.call(sess.token, 'simSyncMasterSheets', {
      scope: opts.scope || syncCfg.scope,
      snapshot: snap
    });
  }

  function resolveInviteBaseOrigin(explicitOrigin) {
    var raw = String(explicitOrigin || '').trim();
    if (raw) return raw.replace(/\/+$/, '') + '/';
    var baseOrigin = '';
    try {
      var loc = global.location;
      if (loc && /^https?:/i.test(loc.protocol || '')) {
        var dir = String(loc.pathname || '/').replace(/[^/]+$/, '');
        baseOrigin = loc.origin + dir;
      }
    } catch (e) {}
    return (baseOrigin || 'https://sim-sekolah-pro.vercel.app/').replace(/\/+$/, '') + '/';
  }

  function buildInviteUrl(opts) {
    opts = opts || {};
    var gasUrl = (global.SEApi && global.SEApi.getGasUrl) ? global.SEApi.getGasUrl() : '';
    var page = opts.page || 'index.html';
    var omitGas = Boolean(opts.omitGas);
    if (!omitGas && !gasUrl && !opts.allowNoGas) return '';
    var syncCfg = getSyncConfig();
    var baseOrigin = resolveInviteBaseOrigin(opts.origin);
    var url = baseOrigin + (page === 'index.html' ? '' : page);
    var params = [];
    if (!omitGas && gasUrl) params.push('gas=' + encodeURIComponent(gasUrl));
    if (opts.mode) params.push('mode=' + encodeURIComponent(opts.mode));
    if (opts.includeSync !== false && syncCfg.syncKey) params.push('sync=' + encodeURIComponent(syncCfg.syncKey));
    if (opts.includeSync !== false && syncCfg.scope && syncCfg.scope !== 'simpro_default') params.push('scope=' + encodeURIComponent(syncCfg.scope));
    if (opts.role && page === 'index.html') params.push('role=' + encodeURIComponent(opts.role));
    if (opts.ws && page === 'index.html') params.push('ws=' + encodeURIComponent(opts.ws));
    if (opts.sub && page === 'index.html') params.push('sub=' + encodeURIComponent(opts.sub));
    if (opts.tid && page === 'index.html') params.push('tid=' + encodeURIComponent(opts.tid));
    return params.length ? (url + '?' + params.join('&')) : url;
  }

  function buildInviteBundle(opts) {
    opts = opts || {};
    var S = global.SimStore;
    var sch = (S && S.getState && S.getState().school) ? S.getState().school : {};
    var schoolName = sch.schoolName || 'Sekolah Kami';
    var gasUrl = (global.SEApi && global.SEApi.getGasUrl) ? global.SEApi.getGasUrl() : '';
    var syncKey = getSyncConfig().syncKey || '';
    var hasSyncReady = Boolean(gasUrl && syncKey);
    var hasGasOnly = Boolean(gasUrl);

    var defs = [
      {
        id: 'kepsek',
        group: 'pimpinan_staf',
        badge: 'KEPALA SEKOLAH',
        title: 'Link Portal Kepala Sekolah',
        audience: 'Kepala Sekolah',
        desc: 'Langsung buka Dasbor Mutu 8 SNP, Meja Pengesahan PDF & QR (|SAH:), Supervisi RPP/Leger & Kontrol PUK Darurat (Read-Only Data Inti).',
        howTo: 'Klik tautan ini untuk membuka Portal Kepala Sekolah. Bila Admin mengatur PIN Kepsek, masukkan 6 digit PIN.',
        requiresSyncKey: true,
        requiresGas: true,
        urlOpts: { role: 'KEPALA_SEKOLAH', page: 'index.html', ws: 'governance', sub: 'otoritas', includeSync: true }
      },
      {
        id: 'guru',
        group: 'pimpinan_staf',
        badge: 'GURU & WALI KELAS',
        title: 'Link Portal Guru & Wali Kelas',
        audience: 'Semua Guru & Wali Kelas',
        desc: 'Tinggal pakai data Siswa, GTK, Kelas & Jadwal dari Admin (Read-Only). Akses penuh RPP+, Presensi QR, Nilai KKTP, LJK OMR & Bank Soal.',
        howTo: 'Buka tautan, tunggu notifikasi data sekolah tersinkron, dan jadwal mengajar dari Waka otomatis langsung tampil di ruang kerja Anda.',
        requiresSyncKey: true,
        requiresGas: true,
        urlOpts: { role: 'GURU', page: 'index.html', ws: 'rpp', sub: 'editor', includeSync: true, tid: opts.guruTid || undefined }
      },
      {
        id: 'tas',
        group: 'pimpinan_staf',
        badge: 'TU / TAS',
        title: 'Link Portal TU / Staf Administrasi',
        audience: 'Tenaga Administrasi Sekolah (TAS)',
        desc: 'Langsung masuk ke Tata Naskah Persuratan Resmi Nasional (10 Template), E-Disposisi, Kas BOS & Inventaris Sarpras.',
        howTo: 'Buka tautan untuk langsung menggunakan modul Surat Resmi, E-Disposisi, Kas BOS & Sarpras sesuai otoritas TAS.',
        requiresSyncKey: true,
        requiresGas: true,
        urlOpts: { role: 'TAS', page: 'index.html', ws: 'tu_ops', sub: 'surat', includeSync: true }
      },
      {
        id: 'siadmin_bi',
        group: 'pimpinan_staf',
        badge: 'SIADMIN BI SMP',
        title: 'Link SiAdmin BI SMP (Auto-Connect ?gas=&sync=)',
        audience: 'Guru Bahasa Indonesia SMP (Kelas VII–IX)',
        desc: 'Langsung terhubung ke 33 Perangkat Deep Learning BI, Jurnal, Nilai SAS/LJK, Jadwal Mengajar & Kaldik Jatim tanpa tempel ulang URL GAS.',
        howTo: 'Klik tautan ini; endpoint Cloud GAS & Kunci Sinkron sekolah otomatis tersimpan ke SiAdmin BI SMP.',
        requiresSyncKey: false,
        requiresGas: false,
        urlOpts: { origin: 'https://siadmin-bi-smp.vercel.app', page: 'index.html', allowNoGas: true, includeSync: true }
      },
      {
        id: 'cloud_staff',
        group: 'pimpinan_staf',
        badge: 'SMARTEDU CLOUD',
        title: 'Link Login Akun Staf (26. SmartEdu One)',
        audience: 'Guru / TAS / Kepsek yang Login Akun GAS',
        desc: 'Untuk input kolaboratif Jurnal, Nilai, Bank Soal, Ujian CBT & Persuratan langsung ke tabel Google Sheets per username masing-masing.',
        howTo: 'Buka tautan lalu masuk menggunakan Username/NIP & Kata Sandi akun sekolah yang dibuat Admin.',
        requiresSyncKey: false,
        requiresGas: true,
        urlOpts: { page: 'cloud.html', includeSync: Boolean(syncKey) }
      },
      {
        id: 'siswa_cbt_cloud',
        group: 'siswa_ortu',
        badge: 'UJIAN CBT ONLINE',
        title: 'Link Siswa: Ujian CBT Online (Server Sekolah)',
        audience: 'Peserta Ujian CBT',
        desc: 'Ruang Ujian CBT Online terhubung Server GAS. Siswa login memakai Username & Password Kartu Peserta dari Admin.',
        howTo: 'Buka tautan ujian, masukkan Username & Password dari Kartu Peserta CBT, lalu masukkan Token Ujian dari Pengawas.',
        requiresSyncKey: false,
        requiresGas: true,
        urlOpts: { page: 'cloud.html', mode: 'siswa', includeSync: false }
      },
      {
        id: 'siswa_cbt_paket',
        group: 'siswa_ortu',
        badge: 'CBT PAKET / RINGAN',
        title: 'Link Siswa: Ruang Ujian Paket (.cbt.json)',
        audience: 'Peserta Ujian CBT Paket Offline/WA',
        desc: 'Halaman ujian cepat tanpa login server untuk file soal .cbt.json + Token Guru (hasil bisa langsung kirim ke WA Guru).',
        howTo: 'Buka tautan ini, unggah file paket soal .cbt.json dari guru, isi Nama/NISN/Kelas & Token Ujian.',
        requiresSyncKey: false,
        requiresGas: false,
        urlOpts: { page: 'ujian.html', allowNoGas: true, includeSync: false }
      },
      {
        id: 'siswa_ortu',
        group: 'siswa_ortu',
        badge: 'SISWA & ORTU',
        title: 'Link Portal Siswa & Orang Tua (Nilai, Izin & Pengumuman)',
        audience: 'Siswa & Orang Tua / Wali',
        desc: 'Pantau nilai akhir KKTP & kehadiran anak (login NIS/NISN + Tanggal Lahir), ajukan Izin/Sakit online ke Wali Kelas & baca Pengumuman.',
        howTo: 'Buka tautan ini, lalu masukkan NIS/NISN dan Tanggal Lahir siswa (format DD-MM-YYYY) untuk melihat laporan atau mengirim izin.',
        requiresSyncKey: true,
        requiresGas: true,
        urlOpts: { role: 'SISWA_ORTU', page: 'index.html', ws: 'governance', sub: 'ortu', includeSync: true }
      },
      {
        id: 'cek_qr',
        group: 'siswa_ortu',
        badge: 'VERIFIKASI QR',
        title: 'Link Cek Keaslian Dokumen & Rapor QR',
        audience: 'Orang Tua, Siswa & Pihak Eksternal',
        desc: 'Validasi keaslian Surat Keterangan, Rapor QR, SK JTM & Berita Acara yang disahkan Kepala Sekolah.',
        howTo: 'Buka tautan lalu pindai QR pada surat/rapor sekolah untuk memastikan keaslian dokumen.',
        requiresSyncKey: false,
        requiresGas: false,
        urlOpts: { page: 'cek.html', omitGas: true, allowNoGas: true, includeSync: false }
      },
      {
        id: 'siswa_pip_lapor',
        group: 'siswa_ortu',
        badge: 'LAPORAN PIP',
        title: 'Link Siswa: Lapor Dana & Unggah Foto PIP',
        audience: 'Siswa & Orang Tua Penerima PIP',
        desc: 'Portal mandiri penerima PIP (SIM-PIP terintegrasi): isi penggunaan dana, unggah 4 foto pencairan/nota/barang, KTP Ayah & Ibu (atas-bawah), KK & Akta Lahir.',
        howTo: 'Buka tautan ini, masukkan NISN & Tanggal Lahir penerima PIP, lengkapi nota & foto berkas, lalu kirim ke petugas PIP sekolah.',
        requiresSyncKey: false,
        requiresGas: false,
        urlOpts: { page: 'pip/index.html', mode: 'lapor', omitGas: true, allowNoGas: true, includeSync: false }
      }
    ];

    return defs.map(function (d) {
      var uOpts = Object.assign({ origin: opts.origin }, d.urlOpts);
      if (d.id === 'siadmin_bi' && d.urlOpts && d.urlOpts.origin) uOpts.origin = d.urlOpts.origin;
      var url = buildInviteUrl(uOpts);
      var ready = d.requiresSyncKey ? hasSyncReady : (d.requiresGas ? hasGasOnly : Boolean(url));
      var waText = '*' + schoolName + ' — ' + d.title + '*\n' +
        'Peruntukan: ' + d.audience + '\n\n' +
        (url ? ('Link Akses:\n' + url + '\n\n') : '') +
        'Cara Pakai: ' + d.howTo;
      return Object.assign({}, d, { url: url, ready: ready, waText: waText });
    });
  }

  function buildBulkShareText(opts) {
    var items = buildInviteBundle(opts);
    var S = global.SimStore;
    var sch = (S && S.getState && S.getState().school) ? S.getState().school : {};
    var schoolName = sch.schoolName || 'Sekolah';
    return '=== PAKET LINK RESMI ' + schoolName.toUpperCase() + ' ===\n\n' +
      items.map(function (it, i) {
        return (i + 1) + '. *' + it.title + '* (' + it.audience + ')\n' +
          (it.url ? it.url : '[Belum aktif — hubungkan GAS & Kunci Sinkron]') + '\n' +
          'Catatan: ' + it.desc;
      }).join('\n\n');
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
    var syncCfg = getSyncConfig();
    var autoCfg = getAutoSyncConfig();
    var snap = exportUnifiedSnapshot();
    var jsonStr = JSON.stringify(snap);
    return global.SEApi.call(sess.token, 'simSnapshotSave', {
      scope: opts.scope || syncCfg.scope || 'simpro_default',
      snapshotJson: jsonStr,
      meta: snap.summary,
      syncNative: opts.syncNative !== undefined ? Boolean(opts.syncNative) : Boolean(autoCfg.syncNative)
    }).then(function (res) {
      var patchSync = { dirtyCols: {} };
      if (res && res.rev) patchSync.remoteRev = Number(res.rev);
      if (res && res.updated_at) patchSync.remoteUpdatedAt = String(res.updated_at);
      if (res && res.updated_by) patchSync.remoteUpdatedBy = String(res.updated_by);
      if (res && res.syncKey) patchSync.syncKey = String(res.syncKey);
      updateSyncConfig(patchSync);
      updateAutoSyncConfig({
        pending: false,
        lastSyncAt: (res && res.updated_at) || new Date().toISOString(),
        lastSyncStatus: 'Tersinkron Rev #' + ((res && res.rev) || '?') + ' (' + Math.round((res && res.bytes ? res.bytes : jsonStr.length) / 1024) + ' KB • ' + ((res && res.chunks) || 1) + ' chunk)',
        lastError: ''
      });
      if (typeof global.SimAppOnCloudSyncApplied === 'function') {
        global.SimAppOnCloudSyncApplied({ pushed: true, rev: (res && res.rev) || 0, updatedAt: (res && res.updated_at) || '' });
      }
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
    var syncCfg = getSyncConfig();
    var tok = (sess && sess.token) || null;
    if (!tok && !syncCfg.syncKey) {
      return Promise.reject(new Error('Masuk akun Cloud GAS atau gunakan Link Undangan Sekolah terlebih dahulu.'));
    }
    return global.SEApi.call(tok, 'simSnapshotGet', {
      scope: opts.scope || syncCfg.scope || 'simpro_default',
      syncKey: syncCfg.syncKey || undefined
    }).then(function (res) {
      if (!res || !res.exists || !res.snapshotJson) {
        return { exists: false, snapshot: null, meta: null, rev: 0, updated_at: '', updated_by: '', nativeMaster: null };
      }
      var parsed = safeJsonParse(res.snapshotJson, null);
      return {
        exists: Boolean(parsed),
        snapshot: parsed,
        nativeMaster: res.nativeMaster || null,
        nativeMasterRev: Number(res.nativeMasterRev || 0),
        meta: res.meta || (parsed && parsed.summary) || null,
        rev: Number(res.rev || (res.meta && res.meta.rev) || 0),
        updated_at: res.updated_at || '',
        updated_by: res.updated_by || ''
      };
    });
  }

  function hydrateAdoptedCloudSession() {
    var sess = getCloudSession();
    if (!sess || !sess.adoptedFromCloud || !sess.token || !global.SEApi || !global.SEApi.hasServer() || !navigator.onLine) {
      return Promise.resolve(sess);
    }
    return global.SEApi.call(sess.token, 'bootstrap', {}).then(function (b) {
      if (!b || !b.role || b.role === 'SISWA') return null;
      var saved = saveCloudSession({
        token: sess.token,
        user: { id: b.userId || '', name: b.name || 'Staf GAS', role: b.role, nip: b.nip || '' }
      });
      var autoCfg = getAutoSyncConfig();
      if (!autoCfg.userExplicitOff && !autoCfg.enabled) updateAutoSyncConfig({ enabled: true });
      if (b.role === 'ADMIN') fetchAdminSyncKeyInfo().catch(function () {});
      return saved;
    }).catch(function () {
      return sess;
    });
  }

  function checkAndPullCloudSnapshot(opts) {
    opts = opts || {};
    if (!global.SEApi || !global.SEApi.hasServer()) return Promise.resolve({ skipped: true, reason: 'no_server' });
    if (!navigator.onLine) return Promise.resolve({ skipped: true, reason: 'offline' });
    var sess = getCloudSession();
    var syncCfg = getSyncConfig();
    var tok = (sess && sess.token) || null;
    if (!tok && !syncCfg.syncKey) return Promise.resolve({ skipped: true, reason: 'no_auth' });
    if (!syncCfg.autoPull && !opts.force) return Promise.resolve({ skipped: true, reason: 'autoPull_off' });

    var nowMs = Date.now();
    if (!opts.force && nowMs - _lastPullCheckMs < 4000) return Promise.resolve({ skipped: true, reason: 'cooldown' });
    if (_pullInFlight) return _pullInFlight;
    _lastPullCheckMs = nowMs;

    function finishPullWithSnapshot(remoteRev, remoteAt, remoteBy) {
      var curCfg = getSyncConfig();
      return pullCloudSnapshot({ scope: opts.scope || curCfg.scope }).then(function (pulled) {
        if (!pulled || !pulled.exists || !pulled.snapshot) return { updated: false, rev: remoteRev };
        if (!opts.force && typeof global.SimIsUserEditingForm === 'function' && global.SimIsUserEditingForm()) {
          global.UnifiedBridge._pendingPullMeta = { scope: opts.scope || curCfg.scope, remoteRev: pulled.rev || remoteRev, updatedAt: pulled.updated_at || remoteAt, updatedBy: pulled.updated_by || remoteBy || '', snapshot: pulled.snapshot, nativeMaster: pulled.nativeMaster || null };
          notifyDeferredPull(global.UnifiedBridge._pendingPullMeta);
          return { updated: false, deferred: true, rev: pulled.rev || remoteRev, reason: 'user_editing' };
        }
        global.UnifiedBridge._pendingPullMeta = null;
        var summary = applyUnifiedSnapshot(pulled.snapshot, {
          mode: opts.replace ? 'replace' : 'smart',
          remoteRev: pulled.rev || remoteRev,
          updatedAt: pulled.updated_at || remoteAt,
          updatedBy: pulled.updated_by || remoteBy || '',
          nativeMaster: pulled.nativeMaster || null
        });
        return {
          updated: true,
          rev: pulled.rev || remoteRev,
          updated_at: pulled.updated_at || remoteAt,
          updated_by: pulled.updated_by || remoteBy || '',
          summary: summary
        };
      });
    }

    _pullInFlight = global.SEApi.call(tok, 'simSyncStatus', {
      scope: opts.scope || syncCfg.scope || 'simpro_default',
      syncKey: syncCfg.syncKey || undefined
    }).then(function (st) {
      updateSyncConfig({ lastPullError: '' });
      if (!st || !st.exists) return { updated: false, rev: 0 };
      var curCfg = getSyncConfig();
      var remoteRev = Number(st.rev || 0);
      var remoteAt = String(st.updated_at || '');
      if (!opts.force && remoteRev > 0 && curCfg.remoteRev === remoteRev) {
        return { updated: false, rev: remoteRev, updated_at: remoteAt };
      }
      var autoCfg = getAutoSyncConfig();
      if (autoCfg.pending && curCfg.remoteRev === remoteRev && !opts.force) {
        return { updated: false, rev: remoteRev, reason: 'local_pending' };
      }
      if (!opts.force && typeof global.SimIsUserEditingForm === 'function' && global.SimIsUserEditingForm()) {
        global.UnifiedBridge._pendingPullMeta = { scope: opts.scope || curCfg.scope, remoteRev: remoteRev, updatedAt: remoteAt, updatedBy: st.updated_by || '', needsFetch: true };
        notifyDeferredPull(global.UnifiedBridge._pendingPullMeta);
        return { updated: false, deferred: true, rev: remoteRev, reason: 'user_editing' };
      }
      return finishPullWithSnapshot(remoteRev, remoteAt, st.updated_by || '');
    }).catch(function (err) {
      var msg = (err && err.message) || String(err);
      if (/tidak dikenal.*simSyncStatus/i.test(msg)) {
        var upgradeHint = 'Backend Google Apps Script belum diperbarui ke v3.37.1 (aksi simSyncStatus / simUpdateContactProfile belum ada). Tempel ulang gas/code.gs & Deploy New version.';
        updateSyncConfig({ lastPullError: upgradeHint });
        if (tok) {
          return finishPullWithSnapshot(1, '', '').catch(function (e2) {
            return { updated: false, error: (e2 && e2.message) || upgradeHint };
          });
        }
        return { updated: false, error: upgradeHint };
      }
      updateSyncConfig({ lastPullError: msg });
      return { updated: false, error: msg };
    }).then(function (out) {
      _pullInFlight = null;
      return out;
    });

    return _pullInFlight;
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
    }, typeof delayMs === 'number' ? delayMs : 1500);
  }

  function notifyExternalChange(tag) {
    if (_suppressAutoSync || global.UnifiedBridge._suppressExternal) return;
    scheduleAutoCloudSync(1500);
  }

  function initAutoCloudSync() {
    if (_autoSyncInitialized) return;
    _autoSyncInitialized = true;
    var bootInvite = absorbSyncFromUrl();

    if (global.SimStore && typeof global.SimStore.subscribe === 'function') {
      global.SimStore.subscribe(function () {
        if (!_suppressAutoSync) {
          var cfg = getSyncConfig();
          var sess = getCloudSession();
          if (!sess || !sess.user || sess.user.role !== 'ADMIN') {
            var nextDirty = Object.assign({}, cfg.dirtyCols || {});
            OP_COLLECTION_FIELDS.forEach(function (k) { nextDirty[k] = 1; });
            updateSyncConfig({ dirtyCols: nextDirty });
          }
        }
        scheduleAutoCloudSync(1500);
      });
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('online', function () {
        var cfg = getAutoSyncConfig();
        if (cfg.enabled && cfg.pending && getCloudSession() && global.SEApi && global.SEApi.hasServer()) {
          pushCloudSnapshot({ silent: true }).catch(function () {});
        } else {
          checkAndPullCloudSnapshot({}).catch(function () {});
        }
      });
      global.addEventListener('focus', function () {
        checkAndPullCloudSnapshot({}).catch(function () {});
      });
    }
    if (global.document && typeof global.document.addEventListener === 'function') {
      global.document.addEventListener('visibilitychange', function () {
        if (!global.document.hidden) {
          checkAndPullCloudSnapshot({}).catch(function () {});
        }
      });
    }
    if (!_autoPullTimer && typeof global.setTimeout === 'function') {
      var scheduleNextAutoPull = function () {
        var waitMs = getAdaptivePullIntervalMs();
        _autoPullTimer = global.setTimeout(function () {
          _autoPullTimer = null;
          if (!global.document || !global.document.hidden) {
            checkAndPullCloudSnapshot({}).catch(function () {});
          }
          scheduleNextAutoPull();
        }, waitMs);
      };
      scheduleNextAutoPull();
    }
    if (bootInvite.hasInvite || getSyncKey() || getCloudSession()) {
      setTimeout(function () {
        hydrateAdoptedCloudSession().then(function () {
          return checkAndPullCloudSnapshot({ force: Boolean(bootInvite.hasInvite) });
        }).catch(function () {});
      }, 120);
    }
  }

  function pullJournalsFromGas(opts) {
    opts = opts || {};
    var sess = getCloudSession();
    var S = global.SimStore;
    if (!global.SEApi || !global.SEApi.hasServer || !global.SEApi.hasServer() || !sess || !sess.token || !S) {
      return Promise.resolve({ ok: false, error: 'Login Cloud GAS aktif diperlukan untuk menarik jurnal SmartEdu One.' });
    }
    var reqPayload = {};
    if (opts.month) reqPayload.month = opts.month;
    return global.SEApi.call(sess.token, 'journalList', reqPayload).then(function (rows) {
      var list = Array.isArray(rows) ? rows : [];
      var merged = 0;
      if (list.length && typeof S.normalizeJournalRecord === 'function') {
        S.mutate(function (s) {
          var existing = Array.isArray(s.journals) ? s.journals.map(S.normalizeJournalRecord) : [];
          var byKey = {};
          existing.forEach(function (j, idx) {
            byKey['id:' + j.id] = idx;
            byKey['sig:' + [j.date, j.lessonHour, j.className, j.subject].join('|').toLowerCase()] = idx;
          });
          list.forEach(function (raw) {
            var n = S.normalizeJournalRecord(Object.assign({}, raw, { source: 'smartedu_gas' }));
            var sigKey = 'sig:' + [n.date, n.lessonHour, n.className, n.subject].join('|').toLowerCase();
            var idx = byKey['id:' + n.id];
            if (idx === undefined) idx = byKey[sigKey];
            if (idx !== undefined) {
              var cur = existing[idx];
              existing[idx] = Object.assign({}, cur, n, {
                attendances: (n.attendances && n.attendances.length) ? n.attendances : cur.attendances,
                attSummary: (n.attSummary && (n.attSummary.H + n.attSummary.S + n.attSummary.I + n.attSummary.A) > 0) ? n.attSummary : cur.attSummary
              });
            } else {
              byKey['id:' + n.id] = existing.length;
              byKey[sigKey] = existing.length;
              existing.unshift(n);
            }
            merged++;
          });
          s.journals = existing;
        }, 'Sinkron Jurnal SmartEdu One', merged + ' entri');
      }
      return { ok: true, merged: merged, total: list.length };
    }).catch(function (err) {
      return { ok: false, error: (err && err.message) || 'Gagal menarik jurnal dari SmartEdu One.' };
    });
  }

  function pushJournalToGas(journalRec, attRows) {
    var sess = getCloudSession();
    if (!global.SEApi || !global.SEApi.hasServer || !global.SEApi.hasServer() || !sess || !sess.token || !journalRec) {
      return Promise.resolve({ skipped: true });
    }
    return global.SEApi.call(sess.token, 'boot', {}).then(function (boot) {
      var classes = (boot && Array.isArray(boot.classes)) ? boot.classes : [];
      var subjects = (boot && Array.isArray(boot.subjects)) ? boot.subjects : [];
      var cObj = classes.find(function (c) { return String(c.name || '').trim().toLowerCase() === String(journalRec.className || '').trim().toLowerCase(); });
      var sObj = subjects.find(function (sb) { return String(sb.name || '').trim().toLowerCase() === String(journalRec.subject || '').trim().toLowerCase(); });
      if (!cObj || !sObj) return { skipped: true, reason: 'unmapped_class_or_subject' };
      var jPayload = {
        id: journalRec.id,
        date: journalRec.date,
        lesson_hour: journalRec.lessonHour || '1-2',
        class_id: cObj.id,
        subject_id: sObj.id,
        topic: journalRec.topic,
        reflection: journalRec.reflection || journalRec.note || '',
        incident_note: journalRec.incidentNote || '',
        photo_url: /^https?:\/\//i.test(journalRec.photoUrl || '') ? journalRec.photoUrl : ''
      };
      var attPayload = Array.isArray(attRows) ? attRows.filter(function (a) { return a && a.studentId; }).map(function (a) {
        return { student_id: a.studentId, status: a.status || 'H', note: a.note || '' };
      }) : [];
      return global.SEApi.call(sess.token, 'journalSave', { journal: jPayload, attendances: attPayload }).then(function (res) {
        return { ok: true, data: res };
      });
    }).catch(function (err) {
      return { ok: false, error: (err && err.message) || 'Sinkron journalSave gagal.' };
    });
  }

  function uploadJournalPhotoToDrive(dataUrl, fileName) {
    var sess = getCloudSession();
    if (!global.SEApi || !global.SEApi.hasServer || !global.SEApi.hasServer() || !sess || !sess.token) {
      return Promise.resolve({ ok: false, skipped: true, fallbackUrl: dataUrl || '' });
    }
    var m = /^data:([^;]+);base64,(.+)$/i.exec(String(dataUrl || ''));
    if (!m) return Promise.resolve({ ok: false, skipped: true, fallbackUrl: dataUrl || '' });
    return global.SEApi.call(sess.token, 'uploadFile', {
      b64: m[2],
      mime: m[1] || 'image/jpeg',
      name: fileName || ('jurnal_' + Date.now() + '.jpg')
    }).then(function (res) {
      if (res && (res.thumb || res.url)) {
        return { ok: true, id: res.id || '', url: res.thumb || res.url, viewUrl: res.url || res.thumb };
      }
      return { ok: false, fallbackUrl: dataUrl };
    }).catch(function (err) {
      return { ok: false, fallbackUrl: dataUrl, error: (err && err.message) || 'Gagal unggah foto ke Google Drive.' };
    });
  }

  function hasPendingCloudPull() {
    return Boolean(global.UnifiedBridge && global.UnifiedBridge._pendingPullMeta);
  }

  function getPendingCloudPullMeta() {
    return (global.UnifiedBridge && global.UnifiedBridge._pendingPullMeta) || null;
  }

  function flushPendingCloudPull() {
    var pending = global.UnifiedBridge && global.UnifiedBridge._pendingPullMeta;
    if (!pending) return Promise.resolve({ updated: false });
    _lastDeferredNotifyRev = 0;
    if (pending.snapshot) {
      global.UnifiedBridge._pendingPullMeta = null;
      var summary = applyUnifiedSnapshot(pending.snapshot, {
        mode: 'smart',
        remoteRev: pending.remoteRev,
        updatedAt: pending.updatedAt,
        updatedBy: pending.updatedBy || '',
        nativeMaster: pending.nativeMaster || null
      });
      return Promise.resolve({ updated: true, rev: pending.remoteRev, summary: summary });
    }
    global.UnifiedBridge._pendingPullMeta = null;
    return checkAndPullCloudSnapshot({ force: true, scope: pending.scope });
  }

  function flushAfterUserSave(opts) {
    opts = opts || {};
    var autoCfg = getAutoSyncConfig();
    var sess = getCloudSession();
    var canPush = Boolean(autoCfg.enabled && autoCfg.pending && sess && global.SEApi && global.SEApi.hasServer && navigator.onLine);
    var pushP = canPush
      ? pushCloudSnapshot({ silent: opts.silent !== false }).catch(function () { return null; })
      : Promise.resolve(null);
    return pushP.then(function () {
      if (hasPendingCloudPull()) return flushPendingCloudPull();
      if (opts.checkRemote) return checkAndPullCloudSnapshot({ force: Boolean(opts.forcePull) });
      return { updated: false };
    });
  }

  function pushContactUpdate(contactPayload) {
    if (!contactPayload || typeof contactPayload !== 'object') return Promise.resolve({ skipped: true });
    var cfg = getSyncConfig();
    var sess = getCloudSession();
    if (!global.SEApi || !global.SEApi.hasServer || !global.SEApi.hasServer()) {
      return Promise.resolve({ skipped: true, reason: 'no_server' });
    }
    var tok = sess && sess.token ? sess.token : null;
    if (!tok && !cfg.syncKey) {
      return Promise.resolve({ skipped: true, reason: 'no_auth' });
    }
    return global.SEApi.call(tok, 'simUpdateContactProfile', {
      scope: cfg.scope || 'simpro_default',
      syncKey: cfg.syncKey || '',
      contact: contactPayload
    }).then(function (res) {
      if (res && res.rev) updateSyncConfig({ remoteRev: Number(res.rev) || cfg.remoteRev || 0 });
      return Object.assign({ ok: true }, res || {});
    }).catch(function (err) {
      return { ok: false, error: (err && err.message) || 'Gagal kirim update kontak ke Cloud.' };
    });
  }

  function getSiAdminAutoConnectUrl() {
    return buildInviteUrl({ origin: 'https://siadmin-bi-smp.vercel.app', page: 'index.html', allowNoGas: true, includeSync: true }) || 'https://siadmin-bi-smp.vercel.app/';
  }

  function exportSiAdminBridgeJson() {
    var S = global.SimStore;
    if (!S || typeof S.getState !== 'function') return null;
    var st = S.getState();
    var sch = st.school || {};
    var dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    var clsMap = {};
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c.name || c.className || c.id; });
    var students = (st.students || []).map(function (stu) {
      return {
        id: stu.id,
        name: stu.name,
        nisn: stu.nisn || stu.nis || '',
        classGroup: stu.className || clsMap[stu.classId] || 'VII-A',
        gender: String(stu.gender || 'L').toUpperCase().indexOf('P') === 0 ? 'P' : 'L'
      };
    });
    var assessments = (st.grades || []).filter(function (g) {
      return g.curved != null || g.sas != null || g.s1 != null || g.f1 != null;
    }).map(function (g, i) {
      var sc = g.curved != null ? g.curved : (g.sas != null ? g.sas : (g.s1 != null ? g.s1 : g.f1));
      return {
        id: 'sp_g_' + i + '_' + Date.now(),
        studentName: g.name || '',
        classGroup: g.className || clsMap[g.classId] || 'VII-A',
        type: 'SAS',
        title: 'SAS / Sync SIM Pro',
        score: Math.round(Number(sc) || 0),
        date: S.todayIso ? S.todayIso() : new Date().toISOString().slice(0, 10)
      };
    });
    var teachingSchedule = (st.schedule || []).filter(function (e) {
      var subj = String(e.subject || e.subjectName || 'Bahasa Indonesia');
      return /indonesia/i.test(subj);
    }).map(function (e, i) {
      var dIdx = Number(e.dayIdx || e.day || 1);
      if (isNaN(dIdx) || dIdx < 1 || dIdx > 6) dIdx = 1;
      return {
        id: 'sp_js_' + i,
        dayIdx: dIdx,
        dayName: dayNames[dIdx] || 'Senin',
        period: 'Jam ' + String(e.slotNo || e.jpNo || 1),
        classGroup: e.className || clsMap[e.classId] || 'VII-A',
        jp: Number(e.jp || 2) || 2,
        babHint: e.subject || 'Bahasa Indonesia'
      };
    });
    return {
      format: 'SIADMIN_FROM_SIMPRO_V1',
      exportedAt: new Date().toISOString(),
      profile: {
        schoolName: sch.schoolName || '',
        schoolAddress: sch.address || '',
        schoolNpsn: sch.npsn || '',
        cityName: sch.schoolCity || '',
        academicYear: sch.academicYear || '2026/2027',
        semester: sch.semester || 'Ganjil',
        principalName: sch.principalName || '',
        principalNip: sch.principalNip || '',
        teacherName: sch.teacherName || '',
        teacherNip: sch.teacherNip || ''
      },
      students: students,
      assessments: assessments,
      attendance: (st.attendance && typeof st.attendance === 'object') ? st.attendance : {},
      webExtra: { teachingSchedule: teachingSchedule }
    };
  }

  function importSiAdminBridgeJson(rawText) {
    var S = global.SimStore;
    if (!S || typeof S.mutate !== 'function') throw new Error('SimStore belum siap.');
    var obj = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
    if (!obj || typeof obj !== 'object') throw new Error('Format JSON SiAdmin BI tidak valid.');
    var stuAdded = 0, gradeUpdated = 0, jourAdded = 0, attMerged = 0;
    S.mutate(function (st) {
      st.students = st.students || [];
      st.grades = st.grades || [];
      st.journals = st.journals || [];
      st.attendance = (st.attendance && typeof st.attendance === 'object') ? st.attendance : {};
      var existStu = {};
      st.students.forEach(function (s) { existStu[String(s.name || '').trim().toLowerCase() + '::' + String(s.className || '').trim().toUpperCase()] = true; });
      (obj.students || []).forEach(function (x, i) {
        var nm = String(x.name || '').trim();
        var cls = String(x.classGroup || 'VII-A').trim();
        var key = nm.toLowerCase() + '::' + cls.toUpperCase();
        if (!nm || existStu[key]) return;
        existStu[key] = true;
        st.students.push({
          id: x.id || ('siadmin_stu_' + i + '_' + Date.now()),
          name: nm,
          nisn: String(x.nisn || ''),
          nis: String(x.nisn || ''),
          className: cls,
          gender: String(x.gender || 'L').toUpperCase().indexOf('P') === 0 ? 'P' : 'L',
          status: 'Aktif'
        });
        stuAdded++;
      });
      if (stuAdded && typeof S.syncStudentsToModules === 'function') S.syncStudentsToModules();

      var byName = {};
      (obj.assessments || []).forEach(function (a) {
        var nm = String(a.studentName || '').trim().toLowerCase();
        if (!nm) return;
        byName[nm] = byName[nm] || [];
        byName[nm].push(Number(a.score || 0));
      });
      st.grades.forEach(function (g) {
        var arr = byName[String(g.name || '').trim().toLowerCase()];
        if (!arr || !arr.length) return;
        var avg = Math.round(arr.reduce(function (a, b) { return a + b; }, 0) / arr.length);
        g.sas = avg;
        g.curved = null;
        gradeUpdated++;
      });

      var existJour = {};
      st.journals.forEach(function (j) { existJour[String(j.date || '') + '::' + String(j.topic || '').trim().toLowerCase()] = true; });
      (obj.journals || []).forEach(function (j, i) {
        var dt = String(j.date || '').slice(0, 10);
        var tp = String(j.topic || '').trim();
        var k = dt + '::' + tp.toLowerCase();
        if (!dt || !tp || existJour[k]) return;
        existJour[k] = true;
        st.journals.unshift({
          id: j.id || ('siadmin_j_' + i + '_' + Date.now()),
          date: dt,
          className: String(j.classGroup || 'VII-A'),
          subject: 'Bahasa Indonesia',
          jp: String(j.jp || 2),
          topic: tp,
          reflection: String(j.reflection || ''),
          note: String(j.notes || '')
        });
        jourAdded++;
      });

      if (obj.attendance && typeof obj.attendance === 'object') {
        Object.keys(obj.attendance).forEach(function (dt) {
          var row = obj.attendance[dt];
          if (row && typeof row === 'object') {
            st.attendance[dt] = Object.assign({}, row, st.attendance[dt] || {});
            attMerged++;
          }
        });
      }
    }, 'Impor Bridge SiAdmin BI SMP', '+' + stuAdded + ' siswa, ' + gradeUpdated + ' nilai SAS, +' + jourAdded + ' jurnal, ' + attMerged + ' hari presensi');
    return { stuAdded: stuAdded, gradeUpdated: gradeUpdated, jourAdded: jourAdded, attMerged: attMerged };
  }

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
    absorbSyncFromUrl: absorbSyncFromUrl,
    consumePendingInviteNav: consumePendingInviteNav,
    getSyncConfig: getSyncConfig,
    updateSyncConfig: updateSyncConfig,
    getSyncKey: getSyncKey,
    setSyncKey: setSyncKey,
    getMyTeacherIdentity: getMyTeacherIdentity,
    setMyTeacherIdentity: setMyTeacherIdentity,
    applyTeacherIdFromInvite: applyTeacherIdFromInvite,
    isMasterLockedOnThisDevice: isMasterLockedOnThisDevice,
    getCloudSession: getCloudSession,
    loginCloudGas: loginCloudGas,
    logoutCloudGas: logoutCloudGas,
    getAutoSyncConfig: getAutoSyncConfig,
    setAutoSyncEnabled: setAutoSyncEnabled,
    updateAutoSyncConfig: updateAutoSyncConfig,
    fetchAdminSyncKeyInfo: fetchAdminSyncKeyInfo,
    rotateAdminSyncKey: rotateAdminSyncKey,
    pushMasterToNativeSheets: pushMasterToNativeSheets,
    buildInviteUrl: buildInviteUrl,
    buildInviteBundle: buildInviteBundle,
    getSiAdminAutoConnectUrl: getSiAdminAutoConnectUrl,
    exportSiAdminBridgeJson: exportSiAdminBridgeJson,
    importSiAdminBridgeJson: importSiAdminBridgeJson,
    buildBulkShareText: buildBulkShareText,
    exportUnifiedSnapshot: exportUnifiedSnapshot,
    applyUnifiedSnapshot: applyUnifiedSnapshot,
    pushCloudSnapshot: pushCloudSnapshot,
    pullCloudSnapshot: pullCloudSnapshot,
    pushContactUpdate: pushContactUpdate,
    hasPendingCloudPull: hasPendingCloudPull,
    getPendingCloudPullMeta: getPendingCloudPullMeta,
    flushPendingCloudPull: flushPendingCloudPull,
    flushAfterUserSave: flushAfterUserSave,
    isDataSaverActive: isDataSaverActive,
    getAdaptivePullIntervalMs: getAdaptivePullIntervalMs,
    _pendingPullMeta: null,
    pullJournalsFromGas: pullJournalsFromGas,
    pushJournalToGas: pushJournalToGas,
    uploadJournalPhotoToDrive: uploadJournalPhotoToDrive,
    checkAndPullCloudSnapshot: checkAndPullCloudSnapshot,
    notifyExternalChange: notifyExternalChange,
    initAutoCloudSync: initAutoCloudSync,
    _suppressExternal: false
  };

  initAutoCloudSync();
})(window);
