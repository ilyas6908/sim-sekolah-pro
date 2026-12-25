/**
 * SIM Sekolah Pro — Cetak Label Rapor (18/Hal Lanskap) & Tanda Terima Rapor (Portrait)
 * Terhubung langsung ke SimStore (Daftar Siswa, Data GTK Wali Kelas & Profil Sekolah).
 */
(function (global) {
  'use strict';

  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function longDate(dt) {
    var d = dt instanceof Date ? dt : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatSlashDateId(dt) {
    var d = dt instanceof Date ? dt : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function formatHariTanggalId(iso) {
    var d = iso ? new Date(String(iso) + 'T00:00:00') : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return HARI[d.getDay()] + ', ' + longDate(d);
  }

  function parseClassRank(name) {
    var s = String(name || '').trim().toUpperCase();
    var m = s.match(/^(IX|VIII|VII|XII|XI|X|VI|IV|V|III|II|I|1[0-2]|[1-9])[\s._-]*(.*)$/);
    var map = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
    var grade = 999, rest = s;
    if (m) {
      grade = map[m[1]] || parseInt(m[1], 10) || 999;
      rest = (m[2] || '').trim();
    }
    return { grade: grade, rest: rest, raw: s };
  }

  function sortClasses(arr) {
    return (arr || []).slice().sort(function (a, b) {
      var ra = parseClassRank(a);
      var rb = parseClassRank(b);
      if (ra.grade !== rb.grade) return ra.grade - rb.grade;
      return ra.rest.localeCompare(rb.rest, 'id', { numeric: true });
    });
  }

  function getClassGroups(filterCls) {
    var S = global.SimStore;
    var st = S.getState();
    var byCls = {};
    (st.students || []).forEach(function (stu) {
      if (!stu || stu.status === 'Pindah/Lulus') return;
      var cn = String(stu.className || 'Umum').trim() || 'Umum';
      if (!byCls[cn]) byCls[cn] = [];
      byCls[cn].push(stu);
    });
    var clsNames = sortClasses(Object.keys(byCls));
    if (filterCls && filterCls !== 'ALL') {
      clsNames = clsNames.filter(function (c) { return c === filterCls; });
    }
    return clsNames.map(function (cn) {
      var wali = (st.staff || []).find(function (g) {
        return g && g.classWali && String(g.classWali).trim().toLowerCase() === cn.toLowerCase();
      });
      var sorted = byCls[cn].slice().sort(function (a, b) {
        return String(a.name || '').localeCompare(String(b.name || ''), 'id') ||
          String(a.nis || '').localeCompare(String(b.nis || ''), 'id', { numeric: true });
      }).map(function (s, idx) {
        return Object.assign({}, s, { _no: idx + 1, _clsName: cn });
      });
      return {
        clsName: cn,
        hrName: wali ? wali.name : (st.school.teacherName || ''),
        hrNip: wali ? wali.nip : (st.school.teacherNip || ''),
        students: sorted
      };
    });
  }

  function formatLabelId(stu, mode) {
    var nis = String((stu && stu.nis) || '').trim();
    var nisn = String((stu && stu.nisn) || '').trim();
    if (mode === 'nis') return nis || '-';
    if (mode === 'nisn') return nisn || '-';
    if (nis && nisn) return nis + '/' + nisn;
    return nis || nisn || '-';
  }

  function buildLabelRaporHtml(groups, o) {
    var pages = [], perPage = 18, cols = 3;
    (groups || []).forEach(function (g) {
      var list = (g && g.students) || [];
      for (var i = 0; i < list.length; i += perPage) {
        pages.push({ clsName: g.clsName, items: list.slice(i, i + perPage) });
      }
    });
    if (!pages.length) return '';
    return '<div class="lbl-wrap">' + pages.map(function (pg, pIdx) {
      var isLast = pIdx === pages.length - 1, rows = [];
      for (var r = 0; r < pg.items.length; r += cols) {
        var cells = [];
        for (var k = 0; k < cols; k++) {
          var s = pg.items[r + k];
          if (!s) {
            cells.push('<div class="lbl-item lbl-empty" aria-hidden="true"><div class="lbl-box"></div></div>');
          } else {
            var nm = String(s.name || '').trim();
            var clsN = 'lbl-name' + (nm.length > 34 ? ' is-xlong' : (nm.length > 24 ? ' is-long' : ''));
            var meta = o.showMeta ? ('<div class="lbl-meta"><span>' + esc(s._clsName || '') + '</span><span></span></div>') : '';
            var noCell = o.showNo ? ('<div class="lbl-no">' + esc(String(s._no || '')) + '</div>') : '';
            cells.push('<div class="lbl-item">' + meta + '<div class="lbl-box"><div class="' + clsN + '">' + esc(nm) + '</div>' +
              '<div class="lbl-bot' + (o.showNo ? '' : ' no-num') + '">' + noCell + '<div class="lbl-id">' + esc(formatLabelId(s, o.idMode)) + '</div></div></div></div>');
          }
        }
        rows.push('<div class="lbl-row">' + cells.join('') + '</div>');
      }
      var cap = o.forScreen ? ('<div class="lbl-page-cap"><span>Halaman ' + (pIdx + 1) + ' / ' + pages.length + '</span><b>Kelas ' + esc(pg.clsName) + ' (' + pg.items.length + ' label)</b></div>') : '';
      return cap + '<div class="lbl-page"' + (isLast ? '' : ' data-page-break="1"') + '>' + rows.join('') + '</div>';
    }).join('') + '</div>';
  }

  function renderLabelRapor(container) {
    if (!container || !global.SimStore) return;
    var S = global.SimStore;
    var st = S.getState();
    var allGroups = getClassGroups('ALL');
    var clsNames = allGroups.map(function (g) { return g.clsName; });
    var uiSt = { cls: clsNames.length === 1 ? clsNames[0] : 'ALL', idMode: 'both', showNo: 1, showMeta: 0, paper: 'F4', q: '' };
    var unchecked = {}, lastGroups = [];

    container.innerHTML = '<div id="raporPrintMount">' +
      '<div class="card">' +
      '<div class="pagehead"><div><h2>Cetak Label Rapor (18 Label / Halaman)</h2><p>Format 3 kolom &times; 6 baris siap tempel sampul rapor, langsung menarik data dari Buku Induk Siswa.</p></div>' +
      '<button type="button" class="btn btn-p" id="rl_print">Cetak / Simpan PDF</button></div>' +
      '<div class="grid3" style="margin-bottom:8px;">' +
      '<div><label>Pilih Kelas</label><select class="inp sm" id="rl_cls">' +
      (clsNames.length > 1 ? '<option value="ALL">Semua Kelas (' + clsNames.length + ' kelas)</option>' : '') +
      (clsNames.length ? clsNames.map(function (c) { return '<option value="' + esc(c) + '"' + (uiSt.cls === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') : '<option value="">Belum ada siswa</option>') +
      '</select></div>' +
      '<div><label>Format Identitas</label><select class="inp sm" id="rl_idmode"><option value="both">NIS / NISN</option><option value="nis">NIS saja</option><option value="nisn">NISN saja</option></select></div>' +
      '<div><label>Ukuran Kertas</label><select class="inp sm" id="rl_paper"><option value="F4">F4 Landscape (330&times;215 mm)</option><option value="A4">A4 Landscape (297&times;210 mm)</option></select></div>' +
      '</div>' +
      '<div class="row-wrap" style="justify-content:space-between;margin-top:6px;">' +
      '<div class="row-wrap">' +
      '<input type="text" class="inp sm" id="rl_q" style="width:210px;" placeholder="Cari nama / NIS / NISN...">' +
      '<label style="display:inline-flex;align-items:center;gap:6px;margin:0;"><input type="checkbox" id="rl_showno" checked> No. urut merah</label>' +
      '<label style="display:inline-flex;align-items:center;gap:6px;margin:0;"><input type="checkbox" id="rl_showmeta"> Nama kelas</label>' +
      '</div><span class="badge b-blue" id="rl_stat">0 label</span></div>' +
      '<details style="margin-top:8px;"><summary style="cursor:pointer;font-size:12px;font-weight:700;">Saring / Pilih Siswa Tertentu</summary><div id="rl_pick" class="lbl-pick-grid" style="margin-top:8px;"></div></details>' +
      '</div><div id="rl_prev" class="lbl-preview-sheet"></div></div>';

    function redraw() {
      var groups = getClassGroups(uiSt.cls);
      var q = uiSt.q.trim().toLowerCase();
      var active = [], matching = [], totalSel = 0, totalPages = 0;
      groups.forEach(function (g) {
        var matched = g.students.filter(function (s) {
          if (!q) return true;
          return [s.name, s.nis, s.nisn, g.clsName].join(' ').toLowerCase().indexOf(q) >= 0;
        });
        matching = matching.concat(matched);
        var picked = matched.filter(function (s) { return !unchecked[s.id]; });
        if (picked.length) {
          totalSel += picked.length;
          totalPages += Math.ceil(picked.length / 18);
          active.push({ clsName: g.clsName, students: picked });
        }
      });
      lastGroups = active;
      container.querySelector('#rl_stat').textContent = totalSel + ' label · ' + totalPages + ' halaman';
      var prBtn = container.querySelector('#rl_print');
      prBtn.disabled = !totalSel;
      var pickBox = container.querySelector('#rl_pick');
      pickBox.innerHTML = matching.length ? matching.map(function (s) {
        return '<label class="lbl-pick-item"><input type="checkbox" data-rl-id="' + esc(s.id) + '" ' + (!unchecked[s.id] ? 'checked' : '') + '><span><b>' + s._no + '.</b> ' + esc(s.name) + ' (' + esc(s._clsName) + ')</span></label>';
      }).join('') : '<div class="hint">Belum ada siswa di Daftar Siswa.</div>';
      pickBox.querySelectorAll('[data-rl-id]').forEach(function (cb) {
        cb.onchange = function () {
          var sid = cb.getAttribute('data-rl-id');
          if (cb.checked) delete unchecked[sid]; else unchecked[sid] = 1;
          redraw();
        };
      });
      container.querySelector('#rl_prev').innerHTML = totalSel
        ? buildLabelRaporHtml(active, Object.assign({ forScreen: true }, uiSt))
        : '<div class="empty">Tambahkan siswa di modul Daftar Siswa untuk mencetak Label Rapor.</div>';
    }

    container.querySelector('#rl_cls').onchange = function () { uiSt.cls = this.value || 'ALL'; redraw(); };
    container.querySelector('#rl_idmode').onchange = function () { uiSt.idMode = this.value; redraw(); };
    container.querySelector('#rl_paper').onchange = function () { uiSt.paper = this.value; };
    container.querySelector('#rl_showno').onchange = function () { uiSt.showNo = this.checked ? 1 : 0; redraw(); };
    container.querySelector('#rl_showmeta').onchange = function () { uiSt.showMeta = this.checked ? 1 : 0; redraw(); };
    container.querySelector('#rl_q').oninput = function () { uiSt.q = this.value; redraw(); };
    container.querySelector('#rl_print').onclick = function () {
      if (!lastGroups.length || !global.UnifiedBridge) return;
      var html = buildLabelRaporHtml(lastGroups, Object.assign({ forScreen: false }, uiSt));
      global.UnifiedBridge.printHtml(html, true, 'Label-Rapor-' + (st.school.semester || 'Ganjil'), { paper: uiSt.paper });
    };
    redraw();
  }

  function buildTandaTerimaHtml(groups, o) {
    var S = global.SimStore;
    var sc = (S && S.getState().school) || {};
    var semUp = String(sc.semester || 'GANJIL').toUpperCase();
    var ay = String(sc.academicYear || '2026/2027');
    var distTxt = formatHariTanggalId(o.distIso);
    var ttdObj = o.ttdIso ? new Date(String(o.ttdIso) + 'T00:00:00') : new Date();
    var cityDate = (sc.schoolCity ? (sc.schoolCity + ', ') : '') + longDate(ttdObj);
    var hmName = sc.principalName || '................................';
    var hmNip = sc.principalNip || '';

    return '<div class="ttd-wrap">' + groups.map(function (g, gIdx) {
      var isLast = gIdx === groups.length - 1;
      var cntL = 0, cntP = 0;
      var rows = g.students.map(function (stu, idx) {
        var gen = String(stu.gender || '').toUpperCase();
        if (gen === 'L') cntL++; else if (gen === 'P') cntP++;
        var sigCls = idx % 2 === 0 ? 'ttd-sig-l' : 'ttd-sig-r';
        var sigNo = stu._no || (idx + 1);
        return '<tr><td class="ttd-c"><b>' + esc(String(sigNo)) + '</b></td><td class="ttd-c"><b>' + esc(stu.nis || '') + '</b></td>' +
          '<td class="ttd-c">' + esc(stu.nisn || '') + '</td><td class="ttd-nm">' + esc(String(stu.name || '').toUpperCase()) + '</td>' +
          '<td class="ttd-c">' + esc(gen || '-') + '</td><td></td><td class="' + sigCls + '">' + esc(String(sigNo)) + '</td></tr>';
      }).join('');
      var hrName = o.overrideHrName || g.hrName || '................................';
      var hrNip = o.overrideHrNip || g.hrNip || '';
      var noteHtml = [];
      if (String(o.noteText || '').trim()) noteHtml.push('<div style="padding:2px 0 3px;font-weight:600;border-bottom:1.2px solid #000">' + esc(o.noteText.trim()) + '</div>');
      for (var k = noteHtml.length; k < 4; k++) noteHtml.push('<div class="ttd-cat-line"></div>');
      return '<div class="ttd-page' + (o.spacious ? ' is-spacious' : '') + '"' + (isLast ? '' : ' data-page-break="1"') + '>' +
        '<div class="ttd-hdr">' +
        '<div class="ttd-hdr-top"><div class="ttd-date-sm">' + esc(formatSlashDateId(new Date())) + '</div><div class="ttd-title-main">TANDA TERIMA RAPOR SEMESTER ' + esc(semUp) + '</div><div></div></div>' +
        '<div class="ttd-hdr-mid"><div class="ttd-cls-code">' + esc(g.clsName) + '</div><div class="ttd-sch-name">' + esc(String(sc.schoolName || 'SATUAN PENDIDIKAN').toUpperCase()) + '</div><div></div></div>' +
        '<div class="ttd-tp">TAHUN PELAJARAN ' + esc(ay) + '</div><div class="ttd-dist">Tanggal dibagikan : <b>' + esc(distTxt) + '</b></div></div>' +
        '<table class="ttd-meta-t"><tbody><tr>' +
        '<td style="width:52%">Wali Kelas &nbsp;&nbsp;: <b>' + esc(hrName) + '</b><br><i><b>' + esc(hrNip ? ('NIP. ' + hrNip) : 'NIP. ...........................') + '</b></i></td>' +
        '<td style="width:48%">Kepala Sekolah &nbsp;: <b>' + esc(hmName) + '</b><br><i><b>' + esc(hmNip ? ('NIP. ' + hmNip) : 'NIP. ...........................') + '</b></i></td></tr></tbody></table>' +
        '<table class="ttd-table"><thead><tr><th style="width:6%">No</th><th style="width:9%">NIS</th><th style="width:13%">NISN</th><th style="width:27%">NAMA SISWA</th><th style="width:5%">L/P</th><th style="width:21%">NAMA ORANG TUA</th><th style="width:19%">TANDA TANGAN</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="ttd-foot-grid"><div><div class="ttd-cat-lbl">CATATAN :</div>' + noteHtml.join('') + '</div>' +
        '<div class="ttd-lp-recap"><div>L = ' + cntL + '</div><div>P = ' + cntP + '</div></div>' +
        '<div><div>' + esc(cityDate) + '</div><div>Wali Kelas,</div><div style="height:40px"></div><div style="font-weight:800">' + esc(hrName) + '</div><div style="font-weight:800">NIP. ' + esc(hrNip || '................................') + '</div></div></div></div>';
    }).join('') + '</div>';
  }

  function renderTandaTerima(container) {
    if (!container || !global.SimStore) return;
    var S = global.SimStore;
    var todayIso = S.todayIso();
    var allGroups = getClassGroups('ALL');
    var clsNames = allGroups.map(function (g) { return g.clsName; });
    var opt = {
      cls: clsNames[0] || 'ALL', paper: 'A4', distIso: todayIso, ttdIso: todayIso,
      spacious: false, noteText: '', q: '', overrideHrName: '', overrideHrNip: ''
    };
    var g0 = allGroups[0];
    if (g0) { opt.overrideHrName = g0.hrName || ''; opt.overrideHrNip = g0.hrNip || ''; }

    container.innerHTML = '<div id="raporPrintMount">' +
      '<div class="card">' +
      '<div class="pagehead"><div><h2>Cetak Tanda Terima Rapor Orang Tua (Zig-Zag)</h2><p>Otomatis menghitung rekap L/P dan mengisi Nama &amp; NIP Wali Kelas dari Direktori GTK.</p></div>' +
      '<button type="button" class="btn btn-p" id="tt_print">Cetak / Simpan PDF</button></div>' +
      '<div class="grid3" style="margin-bottom:8px;">' +
      '<div><label>Pilih Kelas</label><select class="inp sm" id="tt_cls">' +
      (clsNames.length > 1 ? '<option value="ALL">Semua Kelas (' + clsNames.length + ' kelas)</option>' : '') +
      (clsNames.length ? clsNames.map(function (c) { return '<option value="' + esc(c) + '"' + (opt.cls === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') : '<option value="">Belum ada siswa</option>') +
      '</select></div>' +
      '<div><label>Tanggal Dibagikan</label><input type="date" class="inp sm" id="tt_dist" value="' + esc(opt.distIso) + '"></div>' +
      '<div><label>Ukuran Kertas</label><select class="inp sm" id="tt_paper"><option value="A4">A4 Portrait</option><option value="F4">F4 Portrait</option></select></div>' +
      '</div>' +
      '<div class="grid3" style="margin-bottom:8px;">' +
      '<div><label>Wali Kelas</label><input class="inp sm" id="tt_hrnm" value="' + esc(opt.overrideHrName) + '" placeholder="Wali Kelas"></div>' +
      '<div><label>NIP Wali Kelas</label><input class="inp sm" id="tt_hrnip" value="' + esc(opt.overrideHrNip) + '" placeholder="NIP Wali Kelas"></div>' +
      '<div><label>Cari Siswa</label><input class="inp sm" id="tt_q" placeholder="Filter nama / NIS..."></div>' +
      '</div>' +
      '<div class="row-wrap" style="justify-content:space-between;">' +
      '<div class="row-wrap">' +
      '<input class="inp sm" id="tt_note" style="width:260px;" placeholder="Catatan opsional baris 1...">' +
      '<label style="display:inline-flex;align-items:center;gap:6px;margin:0;"><input type="checkbox" id="tt_space"> Baris lega (F4)</label>' +
      '</div><span class="badge b-blue" id="tt_stat">0 siswa</span></div>' +
      '</div><div id="tt_prev" class="ttd-preview-sheet"></div></div>';

    var lastGroups = [];
    function redraw() {
      var groups = getClassGroups(opt.cls === 'ALL' ? 'ALL' : opt.cls);
      var q = opt.q.trim().toLowerCase();
      var out = [], tot = 0;
      groups.forEach(function (g) {
        var list = !q ? g.students : g.students.filter(function (s) {
          return [s.name, s.nis, s.nisn, g.clsName].join(' ').toLowerCase().indexOf(q) >= 0;
        });
        if (list.length) {
          tot += list.length;
          out.push(Object.assign({}, g, { students: list }));
        }
      });
      lastGroups = out;
      container.querySelector('#tt_stat').textContent = tot + ' siswa · ' + out.length + ' kelas';
      container.querySelector('#tt_print').disabled = !tot;
      container.querySelector('#tt_prev').innerHTML = tot
        ? buildTandaTerimaHtml(out, Object.assign({}, opt, {
            overrideHrName: opt.cls === 'ALL' ? '' : opt.overrideHrName,
            overrideHrNip: opt.cls === 'ALL' ? '' : opt.overrideHrNip
          }))
        : '<div class="empty">Tambahkan siswa di Daftar Siswa untuk mencetak Tanda Terima Rapor.</div>';
    }

    container.querySelector('#tt_cls').onchange = function () {
      opt.cls = this.value || 'ALL';
      var g = getClassGroups(opt.cls)[0];
      opt.overrideHrName = (opt.cls !== 'ALL' && g) ? g.hrName : '';
      opt.overrideHrNip = (opt.cls !== 'ALL' && g) ? g.hrNip : '';
      container.querySelector('#tt_hrnm').value = opt.overrideHrName;
      container.querySelector('#tt_hrnip').value = opt.overrideHrNip;
      redraw();
    };
    container.querySelector('#tt_dist').onchange = function () { opt.distIso = opt.ttdIso = this.value || todayIso; redraw(); };
    container.querySelector('#tt_paper').onchange = function () { opt.paper = this.value; };
    container.querySelector('#tt_hrnm').oninput = function () { opt.overrideHrName = this.value; redraw(); };
    container.querySelector('#tt_hrnip').oninput = function () { opt.overrideHrNip = this.value; redraw(); };
    container.querySelector('#tt_note').oninput = function () { opt.noteText = this.value; redraw(); };
    container.querySelector('#tt_q').oninput = function () { opt.q = this.value; redraw(); };
    container.querySelector('#tt_space').onchange = function () { opt.spacious = this.checked; redraw(); };
    container.querySelector('#tt_print').onclick = function () {
      if (!lastGroups.length || !global.UnifiedBridge) return;
      var html = buildTandaTerimaHtml(lastGroups, Object.assign({}, opt, {
        overrideHrName: opt.cls === 'ALL' ? '' : opt.overrideHrName,
        overrideHrNip: opt.cls === 'ALL' ? '' : opt.overrideHrNip
      }));
      global.UnifiedBridge.printHtml(html, false, 'Tanda-Terima-Rapor', { paper: opt.paper });
    };
    redraw();
  }

  global.SimRaporPrints = {
    renderLabelRapor: renderLabelRapor,
    renderTandaTerima: renderTandaTerima
  };
})(window);
