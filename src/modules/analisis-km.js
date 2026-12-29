/**
 * 26. SmartEdu_Claude-Antigravity — Format Analisis Butir Soal & Remedial Kurikulum Merdeka 2026
 * Menyeragamkan tampilan 4 bagian, ekspor Workbook Excel (.xlsx 4-sheet berformula), dan cetak PDF
 * sesuai format rujukan SMP Muhammadiyah 35 Jakarta untuk modul LJK OMR maupun CBT Online.
 */
(function (global) {
  'use strict';

  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var REMEDIAL_FORMS = ['Pembelajaran ulang & tes ulang', 'Bimbingan khusus / tutor sebaya', 'Penugasan terstruktur', 'Latihan soal terbimbing', 'Proyek mini'];
  var ENRICH_FORMS = ['Soal tingkat lanjut (HOTS)', 'Proyek / eksplorasi', 'Tutor sebaya', 'Studi kasus', 'Riset mandiri'];

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function num(v, d) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return '-';
    return Number(v).toFixed(d === undefined ? 1 : d);
  }

  /** Mengubah ISO / YYYY-MM-DD / nomor serial Excel (mis. 46356) menjadi tanggal Indonesia rapi. */
  function formatDateId(val) {
    var s = String(val || '').trim();
    if (!s) {
      var now = new Date();
      return now.getDate() + ' ' + BLN[now.getMonth()] + ' ' + now.getFullYear();
    }
    if (/^\d{5}$/.test(s)) {
      var serial = Number(s);
      var dt = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
      if (!isNaN(dt.getTime())) return dt.getUTCDate() + ' ' + BLN[dt.getUTCMonth()] + ' ' + dt.getUTCFullYear();
    }
    var iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (iso) {
      var mo = parseInt(iso[2], 10) - 1;
      if (mo >= 0 && mo < 12) return parseInt(iso[3], 10) + ' ' + BLN[mo] + ' ' + iso[1];
    }
    var dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
    if (dmy) {
      var m2 = parseInt(dmy[2], 10) - 1;
      if (m2 >= 0 && m2 < 12) return parseInt(dmy[1], 10) + ' ' + BLN[m2] + ' ' + dmy[3];
    }
    return s;
  }

  function dateToIso(val) {
    var s = String(val || '').trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    if (/^\d{5}$/.test(s)) {
      var dt = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000);
      if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
    }
    var dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(s);
    if (dmy) return dmy[3] + '-' + ('0' + dmy[2]).slice(-2) + '-' + ('0' + dmy[1]).slice(-2);
    return new Date().toISOString().slice(0, 10);
  }

  function colLetter(idx0) {
    var n = idx0 + 1, s = '';
    while (n > 0) {
      var rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function badgePill(text, tone) {
    var map = {
      green: 'background:#dcfce7;color:#166534;border:1px solid #86efac',
      blue: 'background:#dbeafe;color:#1d4ed8;border:1px solid #93c5fd',
      red: 'background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5',
      amber: 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d',
      slate: 'background:#f1f5f9;color:#334155;border:1px solid #cbd5e1'
    };
    return '<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;' + (map[tone] || map.slate) + '">' + esc(text) + '</span>';
  }

  function statusTone(txt) {
    var u = String(txt || '').toUpperCase();
    if (u === 'PENGAYAAN') return 'blue';
    if (u === 'TUNTAS' || u === 'DIPAKAI' || u === 'SEDANG') return 'green';
    if (u.indexOf('MUDAH') >= 0) return 'amber';
    if (u.indexOf('REMEDIAL') >= 0 || u.indexOf('BELUM') >= 0 || u.indexOf('SUKAR') >= 0) return 'red';
    return 'slate';
  }

  function datalistHtml(id, items) {
    return '<datalist id="' + id + '">' + items.map(function (x) { return '<option value="' + esc(x) + '"></option>'; }).join('') + '</datalist>';
  }

  /** Merender 4 Sub-Tab Format Kurikulum Merdeka (+ tab pendamping Psikometri bila ada). */
  function renderTabs(container, m, opts) {
    if (!container || !m) return;
    opts = opts || {};
    var id = m.ident || {}, sm = m.summary || {}, keys = m.keys || [], rows = m.rows || [];
    var remRows = m.remedialRows || [], enrRows = m.enrichmentRows || [];
    var tab = opts.activeTab || 'ident';
    var ro = !!opts.readOnly;
    var extraTabs = opts.extraTabs || [];

    var tabDefs = [
      { k: 'ident', l: '1. Identitas & Ringkasan' },
      { k: 'pg', l: '2. Analisis PG & Ketuntasan' },
      { k: 'rem', l: '3. Program Remedial (' + remRows.length + ')' },
      { k: 'enr', l: '4. Program Pengayaan (' + enrRows.length + ')' }
    ].concat(extraTabs.map(function (x) { return { k: x.id, l: x.label }; }));

    if (!tabDefs.some(function (t) { return t.k === tab; })) tab = 'ident';

    var ribbonHtml =
      '<div class="kpi-grid" style="margin-bottom:12px">' +
      [
        ['Peserta', sm.studentCount || 0, '#4f46e5'],
        ['Rata-Rata / Rentang', num(sm.mean, 1) + ' (' + num(sm.min, 0) + '–' + num(sm.max, 0) + ')', '#0ea5e9'],
        ['Tuntas (KKTP ' + (id.kktp || 75) + ')', (sm.tuntas || 0) + ' (' + num(sm.classicalPct, 1) + '%)', '#10b981'],
        ['Remedial / Pengayaan', (sm.remedial || 0) + ' Rem · ' + (sm.pengayaan || 0) + ' Peng', '#f59e0b']
      ].map(function (x) {
        return '<div class="sc"><div class="ic" style="background:' + x[2] + ';width:10px;border-radius:4px"></div><div><b>' + esc(x[1]) + '</b><span>' + esc(x[0]) + '</span></div></div>';
      }).join('') +
      '</div>';

    var tabBarHtml = '<div class="tabs" id="km-tabs" style="margin-bottom:12px;flex-wrap:wrap">' +
      tabDefs.map(function (t) {
        return '<button type="button" class="' + (tab === t.k ? 'on' : '') + '" data-kmtab="' + esc(t.k) + '">' + esc(t.l) + '</button>';
      }).join('') +
      '</div>';

    var bodyHtml = '';
    if (tab === 'ident') {
      var dis = ro ? ' disabled' : '';
      bodyHtml =
        '<div class="grid2">' +
        '<div class="card">' +
        '<h3 style="margin-top:0">A. Identitas & Pengaturan Asesmen</h3>' +
        '<p class="hint" style="margin-top:2px">Otomatis terisi dari Profil Sekolah & akun guru; ubah bila perlu sebelum mencetak atau mengunduh Excel.</p>' +
        '<div class="grid2">' +
        '<div><label>Nama Satuan Pendidikan</label><input class="inp km-id" data-kmid="sekolah" value="' + esc(id.sekolah || '') + '"' + dis + '></div>' +
        '<div><label>Mata Pelajaran</label><input class="inp km-id" data-kmid="mapel" value="' + esc(id.mapel || '') + '"' + dis + '></div>' +
        '<div><label>Kelas / Fase</label><input class="inp km-id" data-kmid="kelasFase" value="' + esc(id.kelasFase || '') + '"' + dis + '></div>' +
        '<div><label>Semester / Tahun Pelajaran</label><input class="inp km-id" data-kmid="semTp" value="' + esc(id.semTp || '') + '"' + dis + '></div>' +
        '<div><label>Jenis Asesmen</label><input class="inp km-id" data-kmid="jenisAsesmen" value="' + esc(id.jenisAsesmen || '') + '"' + dis + '></div>' +
        '<div><label>Tanggal Pelaksanaan</label><input type="date" class="inp km-id" data-kmid="tglIso" value="' + esc(dateToIso(id.tglIso || id.tglDisplay)) + '"' + dis + '></div>' +
        '<div><label>Guru Mata Pelajaran</label><input class="inp km-id" data-kmid="guru" value="' + esc(id.guru || '') + '"' + dis + '></div>' +
        '<div><label>NIP / NBM Guru</label><input class="inp km-id" data-kmid="nipGuru" value="' + esc(id.nipGuru || '') + '"' + dis + '></div>' +
        '<div><label>Kepala Sekolah</label><input class="inp km-id" data-kmid="kepsek" value="' + esc(id.kepsek || '') + '"' + dis + '></div>' +
        '<div><label>NIP / NBM Kepala Sekolah</label><input class="inp km-id" data-kmid="nipKepsek" value="' + esc(id.nipKepsek || '') + '"' + dis + '></div>' +
        '<div><label>KKTP (Batas Minimal Tuntas)</label><input type="number" min="0" max="100" class="inp km-id" data-kmid="kktp" value="' + esc(id.kktp !== undefined ? id.kktp : 75) + '"' + (opts.lockKktp || ro ? ' disabled' : '') + '></div>' +
        '<div><label>Batas Minimal Pengayaan</label><input type="number" min="50" max="100" class="inp km-id" data-kmid="pengayaanMin" value="' + esc(id.pengayaanMin !== undefined ? id.pengayaanMin : 90) + '"' + dis + '></div>' +
        '</div>' +
        '</div>' +
        '<div class="card">' +
        '<h3 style="margin-top:0">B. Ringkasan Hasil Kelas (Otomatis)</h3>' +
        '<table class="tb"><tbody>' +
        [
          ['Jumlah Soal PG Aktif', sm.pgCount || 0],
          ['Jumlah Peserta Didik Terisi', sm.studentCount || 0],
          ['Rata-Rata Nilai Kelas', num(sm.mean, 1)],
          ['Nilai Tertinggi', num(sm.max, 1)],
          ['Nilai Terendah', num(sm.min, 1)],
          ['Jumlah Siswa TUNTAS', sm.tuntas || 0],
          ['Jumlah Siswa REMEDIAL', sm.remedial || 0],
          ['Jumlah Siswa PENGAYAAN', sm.pengayaan || 0],
          ['Persentase Ketuntasan Klasikal', num(sm.classicalPct, 1) + '%']
        ].map(function (r) {
          return '<tr><td>' + esc(r[0]) + '</td><td class="c" style="font-weight:800">' + esc(r[1]) + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        '<div class="hint" style="margin-top:10px">Kota tanda tangan: <b>' + esc(id.kota || '-') + '</b> · Tanggal dokumen: <b>' + esc(formatDateId(id.tglIso || id.tglDisplay)) + '</b></div>' +
        '</div></div>';
    } else if (tab === 'pg') {
      var qColsHead = keys.map(function (q) { return '<th class="c" style="min-width:34px">' + q.no + '</th>'; }).join('');
      var keyRow = '<tr style="background:#fef9c3;font-weight:700"><td></td><td>KUNCI JAWABAN</td>' +
        keys.map(function (q) { return '<td class="c">' + esc(q.key) + '</td>'; }).join('') +
        '<td class="c">' + keys.length + '</td><td class="c">-</td><td class="c">100</td><td class="c">KKTP: ' + esc(id.kktp || 75) + '</td><td class="c">Otomatis</td></tr>';
      var stuRowsHtml = rows.map(function (r, idx) {
        var cells = (r.pgAns || []).map(function (ans, qi) {
          var ok = r.pgOk && r.pgOk[qi];
          var bg = ans === '-' || !ans ? '#f8fafc' : (ok ? '#dcfce7' : '#fee2e2');
          return '<td class="c" style="background:' + bg + '">' + esc(ans || '-') + '</td>';
        }).join('');
        return '<tr><td class="c">' + (idx + 1) + '</td><td><b>' + esc(r.nama) + '</b>' + (r.kelas ? '<div class="hint" style="margin:0;font-size:11px">' + esc(r.kelas) + '</div>' : '') + '</td>' +
          cells +
          '<td class="c"><b>' + r.pgBenar + '</b></td><td class="c">' + r.pgSalah + '</td><td class="c"><b>' + num(r.nilaiAwal, 1) + '</b></td>' +
          '<td class="c">' + badgePill(r.statusKktp, statusTone(r.statusKktp)) + '</td>' +
          '<td class="c">' + badgePill(r.tindakLanjut, statusTone(r.tindakLanjut)) + '</td></tr>';
      }).join('');
      var statFoot = [
        ['Jumlah Siswa Menjawab Benar', function (q) { return q.rightCount; }, 'Rata-Rata Nilai', num(sm.mean, 1)],
        ['Jumlah Siswa Menjawab Salah', function (q) { return q.wrongCount; }, 'Nilai Tertinggi', num(sm.max, 1)],
        ['Indeks Kesukaran Soal (P = B/JS)', function (q) { return num(q.p, 2); }, 'Nilai Terendah', num(sm.min, 1)],
        ['Kategori Tingkat Kesukaran', function (q) { return badgePill(q.pCat, statusTone(q.pCat)); }, 'Siswa Tuntas', sm.tuntas || 0],
        ['Persentase Benar (%)', function (q) { return q.pct + '%'; }, 'Siswa Remedial', sm.remedial || 0],
        ['Rekomendasi Butir Soal', function (q) { return badgePill(q.recKm, statusTone(q.recKm)); }, 'Ketuntasan Klasikal', num(sm.classicalPct, 1) + '%']
      ].map(function (sr) {
        return '<tr style="background:#f8fafc;font-size:12px"><td colspan="2"><b>' + sr[0] + '</b></td>' +
          keys.map(function (q) { return '<td class="c">' + sr[1](q) + '</td>'; }).join('') +
          '<td colspan="3"></td><td class="c"><b>' + sr[2] + '</b></td><td class="c"><b>' + sr[3] + '</b></td></tr>';
      }).join('');
      bodyHtml = '<div class="card"><h3 style="margin-top:0">Matriks Jawaban Siswa & Analisis Butir PG</h3>' +
        '<p class="hint" style="margin-top:2px">Keterangan warna jawaban: hijau = benar sesuai kunci, merah = salah. Rekomendasi butir memakai Indeks Kesukaran P = B/JS (&gt;0,70 Revisi Mudah · 0,30–0,70 Dipakai · &lt;0,30 Revisi Sukar).</p>' +
        (keys.length ? '<div class="tw"><table class="tb" style="font-size:12px"><thead><tr><th class="c">No</th><th style="min-width:170px">Nama Peserta Didik</th>' + qColsHead + '<th class="c">Benar</th><th class="c">Salah</th><th class="c">Nilai</th><th class="c">Status KKTP</th><th class="c">Tindak Lanjut</th></tr></thead><tbody>' + keyRow + stuRowsHtml + statFoot + '</tbody></table></div>'
          : '<p class="hint">Belum ada butir Pilihan Ganda (PG) aktif untuk matriks jawaban. Nilai & status KKTP tetap dapat dipantau di tab Remedial / Pengayaan atau Psikometri.</p>') +
        '</div>';
    } else if (tab === 'rem') {
      var capChecked = id.remCapKkm !== false;
      var remHeaderCtrl = opts.hideCapToggle ? '' :
        '<label style="display:flex;gap:8px;align-items:center;margin-bottom:10px;font-size:13px"><input type="checkbox" id="km-remcap"' + (capChecked ? ' checked' : '') + (ro ? ' disabled' : '') + '> Batasi Nilai Akhir Remedial maksimal KKTP (' + esc(id.kktp || 75) + ') <span class="hint" style="margin:0">(hilangkan centang untuk MAX penuh seperti rumus Excel template)</span></label>';
      bodyHtml = '<div class="card"><h3 style="margin-top:0">3. Program & Daftar Pelaksanaan Remedial</h3>' +
        '<p class="hint" style="margin-top:2px">Diisi otomatis untuk peserta dengan Nilai Awal &lt; KKTP (' + esc(id.kktp || 75) + '). Nilai Akhir otomatis mengambil nilai terbaik MAX(Nilai Awal, Nilai Remedial).</p>' +
        remHeaderCtrl + datalistHtml('km-rem-dl', REMEDIAL_FORMS) +
        (remRows.length ? '<div class="tw"><table class="tb"><thead><tr><th class="c">No</th><th>Nama Peserta Didik</th><th class="c">Nilai Awal</th><th style="min-width:190px">TP / Materi yang Belum Dikuasai</th><th style="min-width:175px">Bentuk Pembelajaran Remedial</th><th class="c">Nilai Remedial</th><th class="c">Nilai Akhir</th><th class="c">Keterangan</th></tr></thead><tbody>' +
          remRows.map(function (r, idx) {
            return '<tr><td class="c">' + (idx + 1) + '</td><td><b>' + esc(r.nama) + '</b><div class="hint" style="margin:0">' + esc(r.kelas || '') + '</div></td>' +
              '<td class="c">' + num(r.nilaiAwal, 1) + '</td>' +
              '<td><input class="inp sm km-rem-in" data-remid="' + esc(r.id) + '" data-field="tp" value="' + esc(r.tpBelumDikuasai || '') + '" placeholder="TP / Materi..."' + (ro ? ' disabled' : '') + '></td>' +
              '<td><input class="inp sm km-rem-in" list="km-rem-dl" data-remid="' + esc(r.id) + '" data-field="bentuk" value="' + esc(r.bentuk || '') + '" placeholder="Pilih / ketik..."' + (ro ? ' disabled' : '') + '></td>' +
              '<td class="c"><input type="number" min="0" max="100" step="any" class="inp sm km-rem-in" data-remid="' + esc(r.id) + '" data-field="nilai" value="' + (r.nilaiRemedial === '' || r.nilaiRemedial === undefined || r.nilaiRemedial === null ? '' : esc(r.nilaiRemedial)) + '" style="width:76px;text-align:center"' + (ro ? ' disabled' : '') + '></td>' +
              '<td class="c"><b>' + num(r.nilaiAkhir, 1) + '</b></td>' +
              '<td class="c">' + badgePill(r.status, statusTone(r.status)) + '</td></tr>';
          }).join('') +
          '</tbody></table></div>' : '<p class="hint">Seluruh peserta sudah mencapai KKTP (' + esc(id.kktp || 75) + ').</p>') +
        '</div>';
    } else if (tab === 'enr') {
      bodyHtml = '<div class="card"><h3 style="margin-top:0">4. Program & Daftar Pelaksanaan Pengayaan</h3>' +
        '<p class="hint" style="margin-top:2px">Diisi otomatis untuk peserta dengan Nilai Asesmen &ge; Batas Pengayaan (' + esc(id.pengayaanMin || 90) + ').</p>' +
        datalistHtml('km-enr-dl', ENRICH_FORMS) +
        (enrRows.length ? '<div class="tw"><table class="tb"><thead><tr><th class="c">No</th><th>Nama Peserta Didik</th><th class="c">Nilai Asesmen</th><th style="min-width:190px">Bentuk Kegiatan Pengayaan</th><th style="min-width:180px">Produk / Hasil Pengayaan</th><th style="min-width:180px">Catatan / Apresiasi Guru</th></tr></thead><tbody>' +
          enrRows.map(function (r, idx) {
            return '<tr><td class="c">' + (idx + 1) + '</td><td><b>' + esc(r.nama) + '</b><div class="hint" style="margin:0">' + esc(r.kelas || '') + '</div></td>' +
              '<td class="c"><b>' + num(r.nilai, 1) + '</b></td>' +
              '<td><input class="inp sm km-enr-in" list="km-enr-dl" data-enrid="' + esc(r.id) + '" data-field="kegiatan" value="' + esc(r.kegiatan || '') + '" placeholder="Proyek / HOTS / Tutor..."' + (ro ? ' disabled' : '') + '></td>' +
              '<td><input class="inp sm km-enr-in" data-enrid="' + esc(r.id) + '" data-field="produk" value="' + esc(r.produk || '') + '" placeholder="Produk / tugas..."' + (ro ? ' disabled' : '') + '></td>' +
              '<td><input class="inp sm km-enr-in" data-enrid="' + esc(r.id) + '" data-field="catatan" value="' + esc(r.catatan || '') + '" placeholder="Apresiasi guru..."' + (ro ? ' disabled' : '') + '></td></tr>';
          }).join('') +
          '</tbody></table></div>' : '<p class="hint">Belum ada peserta yang mencapai batas pengayaan (&ge; ' + esc(id.pengayaanMin || 90) + ').</p>') +
        '</div>';
    } else {
      var found = extraTabs.filter(function (x) { return x.id === tab; })[0];
      bodyHtml = found ? found.html : '';
    }

    container.innerHTML = ribbonHtml + tabBarHtml + '<div id="km-tab-body">' + bodyHtml + '</div>';

    container.querySelector('#km-tabs').onclick = function (ev) {
      var btn = ev.target.closest('[data-kmtab]');
      if (!btn || !opts.onTabChange) return;
      opts.onTabChange(btn.dataset.kmtab);
    };
    if (opts.onIdentityChange) {
      var inputs = container.querySelectorAll('.km-id');
      for (var i = 0; i < inputs.length; i++) {
        inputs[i].onchange = function () { opts.onIdentityChange(this.dataset.kmid, this.value); };
      }
    }
    var capBox = container.querySelector('#km-remcap');
    if (capBox && opts.onCapChange) {
      capBox.onchange = function () { opts.onCapChange(this.checked); };
    }
    if (opts.onRemedialEdit) {
      var rInputs = container.querySelectorAll('.km-rem-in');
      for (var j = 0; j < rInputs.length; j++) {
        rInputs[j].onchange = function () { opts.onRemedialEdit(this.dataset.remid, this.dataset.field, this.value); };
      }
    }
    if (opts.onEnrichmentEdit) {
      var eInputs = container.querySelectorAll('.km-enr-in');
      for (var k = 0; k < eInputs.length; k++) {
        eInputs[k].onchange = function () { opts.onEnrichmentEdit(this.dataset.enrid, this.dataset.field, this.value); };
      }
    }
  }

  /** Membuat Workbook Excel 4-Sheet Kurikulum Merdeka dengan rumus dinamis anti-#REF!. */
  function buildWorkbook(m) {
    var XLSX = global.XLSX;
    if (!XLSX) throw new Error('Pustaka Excel (XLSX) belum dimuat.');
    var id = m.ident || {}, sm = m.summary || {}, keys = m.keys || [], rows = m.rows || [];
    var remRows = m.remedialRows || [], enrRows = m.enrichmentRows || [];
    var tglTxt = formatDateId(id.tglIso || id.tglDisplay);
    var kktp = Number(id.kktp !== undefined ? id.kktp : 75);
    var pengMin = Number(id.pengayaanMin !== undefined ? id.pengayaanMin : 90);
    var capKkm = id.remCapKkm !== false;

    // --- SHEET 2 TERLEBIH DAHULU AGAR KOORDINAT RUMUS UNTUK SHEET 1 PASTI TEPAT ---
    var qCount = Math.max(1, keys.length);
    var colB = 2 + qCount, colS = colB + 1, colN = colB + 2, colSt = colB + 3, colTl = colB + 4;
    var rStuStart = 8; // Excel baris 8 (0-idx = 7)
    var rStuEnd = rStuStart + Math.max(rows.length, 1) - 1;
    var rStat = [rStuEnd + 1, rStuEnd + 2, rStuEnd + 3, rStuEnd + 4, rStuEnd + 5, rStuEnd + 6];
    var lB = colLetter(colB), lS = colLetter(colS), lN = colLetter(colN), lSt = colLetter(colSt), lTl = colLetter(colTl);

    var aoa2 = [
      ['ANALISIS BUTIR SOAL PILIHAN GANDA & KETUNTASAN BELAJAR (KURIKULUM MERDEKA 2026/2027)'],
      ['Satuan Pendidikan : ' + (id.sekolah || '-'), '', 'Mata Pelajaran : ' + (id.mapel || '-'), '', 'Kelas / Fase : ' + (id.kelasFase || '-')],
      ['Jenis Asesmen : ' + (id.jenisAsesmen || '-'), '', 'Semester / TP : ' + (id.semTp || '-'), '', 'KKTP : ' + kktp + ' | Pengayaan >= ' + pengMin],
      [],
      ['No', 'Nama Peserta Didik', 'JAWABAN SISWA PER NOMOR SOAL (ISIKAN A / B / C / D)'].concat(new Array(qCount - 1).fill(''), ['Benar', 'Salah', 'Nilai', 'Status KKTP', 'Tindak Lanjut']),
      ['', ''].concat(keys.length ? keys.map(function (q) { return q.no; }) : ['-'], ['', '', '', '', '']),
      ['', 'KUNCI JAWABAN'].concat(keys.length ? keys.map(function (q) { return q.key; }) : ['-'], [keys.length, '-', 100, 'KKTP: ' + kktp, 'Otomatis'])
    ];

    var allPurePg = keys.length > 0 && rows.every(function (r) {
      return Math.abs(Number(r.nilaiAwal || 0) - (r.pgBenar / keys.length * 100)) < 0.15;
    });

    var dataRows2 = rows.length ? rows : [{ nama: '(Belum ada peserta)', pgAns: new Array(qCount).fill(''), pgBenar: 0, pgSalah: 0, nilaiAwal: 0, statusKktp: 'BELUM TUNTAS', tindakLanjut: 'REMEDIAL' }];
    dataRows2.forEach(function (r, idx) {
      var rowNo = rStuStart + idx;
      var ansCells = keys.length ? (r.pgAns || []) : ['-'];
      var rowArr = [rows.length ? idx + 1 : '', r.nama].concat(ansCells, [null, null, null, null, null]);
      aoa2.push(rowArr);
    });

    // 6 baris ringkasan bawah
    var footTitles = [
      ['Jumlah Siswa Menjawab Benar', 'Rata-Rata Nilai'],
      ['Jumlah Siswa Menjawab Salah', 'Nilai Tertinggi'],
      ['Indeks Kesukaran Soal (P = B/JS)', 'Nilai Terendah'],
      ['Kategori Tingkat Kesukaran', 'Siswa Tuntas'],
      ['Persentase Benar (%)', 'Siswa Remedial'],
      ['Rekomendasi Butir Soal', 'Ketuntasan Klasikal']
    ];
    footTitles.forEach(function (ft) {
      var rr = [ft[0], ''].concat(new Array(qCount).fill(null), ['', '', '', ft[1], null]);
      aoa2.push(rr);
    });

    var ws2 = XLSX.utils.aoa_to_sheet(aoa2);
    ws2['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: colTl } },
      { s: { r: 4, c: 0 }, e: { r: 5, c: 0 } },
      { s: { r: 4, c: 1 }, e: { r: 5, c: 1 } },
      { s: { r: 4, c: 2 }, e: { r: 4, c: 2 + qCount - 1 } },
      { s: { r: 4, c: colB }, e: { r: 5, c: colB } },
      { s: { r: 4, c: colS }, e: { r: 5, c: colS } },
      { s: { r: 4, c: colN }, e: { r: 5, c: colN } },
      { s: { r: 4, c: colSt }, e: { r: 5, c: colSt } },
      { s: { r: 4, c: colTl }, e: { r: 5, c: colTl } }
    ];
    rStat.forEach(function (sr1) {
      ws2['!merges'].push({ s: { r: sr1 - 1, c: 0 }, e: { r: sr1 - 1, c: 1 } });
    });

    // Isi sel berformula pada baris siswa di ws2
    var qStartL = colLetter(2), qEndL = colLetter(2 + Math.max(0, keys.length - 1));
    dataRows2.forEach(function (r, idx) {
      var r1 = rStuStart + idx, r0 = r1 - 1;
      var hasPgF = rows.length && keys.length;
      ws2[lB + r1] = hasPgF
        ? { t: 'n', f: 'SUMPRODUCT(--(' + qStartL + r1 + ':' + qEndL + r1 + '=$' + qStartL + '$7:$' + qEndL + '$7))', v: r.pgBenar || 0 }
        : { t: 'n', v: r.pgBenar || 0 };
      ws2[lS + r1] = hasPgF
        ? { t: 'n', f: 'MAX(0,$' + lB + '$7-' + lB + r1 + ')', v: r.pgSalah || 0 }
        : { t: 'n', v: r.pgSalah || 0 };
      ws2[lN + r1] = (hasPgF && allPurePg)
        ? { t: 'n', f: 'ROUND(' + lB + r1 + '/MAX(1,$' + lB + '$7)*100,1)', v: Number(num(r.nilaiAwal, 1)), z: '0.0' }
        : { t: 'n', v: Number(num(r.nilaiAwal, 1)), z: '0.0' };
      ws2[lSt + r1] = { t: 's', f: 'IF(' + lN + r1 + ">='1_IDENTITAS'!$C$16,\"TUNTAS\",\"BELUM TUNTAS\")", v: r.statusKktp || 'BELUM TUNTAS' };
      ws2[lTl + r1] = { t: 's', f: 'IF(' + lN + r1 + ">='1_IDENTITAS'!$C$17,\"PENGAYAAN\",IF(" + lN + r1 + ">='1_IDENTITAS'!$C$16,\"TUNTAS\",\"REMEDIAL\"))", v: r.tindakLanjut || 'REMEDIAL' };
    });

    // Isi sel berformula pada 6 baris ringkasan bawah di ws2
    if (rows.length) {
      for (var qj = 0; qj < qCount; qj++) {
        var qc = colLetter(2 + qj);
        var qObj = keys[qj];
        if (qObj) {
          ws2[qc + rStat[0]] = { t: 'n', f: 'COUNTIF(' + qc + rStuStart + ':' + qc + rStuEnd + ',' + qc + '$7)', v: qObj.rightCount };
          ws2[qc + rStat[1]] = { t: 'n', f: 'MAX(0,COUNTA($B$' + rStuStart + ':$B$' + rStuEnd + ')-' + qc + rStat[0] + ')', v: qObj.wrongCount };
          ws2[qc + rStat[2]] = { t: 'n', f: 'IFERROR(' + qc + rStat[0] + '/COUNTA($B$' + rStuStart + ':$B$' + rStuEnd + '),0)', v: Number(qObj.p || 0), z: '0.00' };
          ws2[qc + rStat[3]] = { t: 's', f: 'IF(' + qc + rStat[2] + '>0.7,"Mudah",IF(' + qc + rStat[2] + '<0.3,"Sukar","Sedang"))', v: qObj.pCat };
          ws2[qc + rStat[4]] = { t: 'n', f: qc + rStat[2], v: Number(qObj.p || 0), z: '0%' };
          ws2[qc + rStat[5]] = { t: 's', f: 'IF(' + qc + rStat[2] + '>0.7,"Revisi (Mudah)",IF(' + qc + rStat[2] + '<0.3,"Revisi (Sukar)","Dipakai"))', v: qObj.recKm };
        }
      }
    }
    var nRange = lN + rStuStart + ':' + lN + rStuEnd;
    var sRange = lSt + rStuStart + ':' + lSt + rStuEnd;
    var tRange = lTl + rStuStart + ':' + lTl + rStuEnd;
    ws2[lTl + rStat[0]] = rows.length ? { t: 'n', f: 'IFERROR(AVERAGE(' + nRange + '),0)', v: Number(num(sm.mean, 1)), z: '0.0' } : { t: 'n', v: 0, z: '0.0' };
    ws2[lTl + rStat[1]] = rows.length ? { t: 'n', f: 'IFERROR(MAX(' + nRange + '),0)', v: Number(num(sm.max, 1)), z: '0.0' } : { t: 'n', v: 0, z: '0.0' };
    ws2[lTl + rStat[2]] = rows.length ? { t: 'n', f: 'IFERROR(MIN(' + nRange + '),0)', v: Number(num(sm.min, 1)), z: '0.0' } : { t: 'n', v: 0, z: '0.0' };
    ws2[lTl + rStat[3]] = rows.length ? { t: 'n', f: 'COUNTIF(' + sRange + ',"TUNTAS")', v: sm.tuntas || 0 } : { t: 'n', v: 0 };
    ws2[lTl + rStat[4]] = rows.length ? { t: 'n', f: 'COUNTIF(' + tRange + ',"REMEDIAL")', v: sm.remedial || 0 } : { t: 'n', v: 0 };
    ws2[lTl + rStat[5]] = rows.length ? { t: 'n', f: 'IFERROR(COUNTIF(' + sRange + ',"TUNTAS")/COUNTA($B$' + rStuStart + ':$B$' + rStuEnd + '),0)', v: sm.studentCount ? (sm.tuntas / sm.studentCount) : 0, z: '0.0%' } : { t: 'n', v: 0, z: '0.0%' };
    ws2['!cols'] = [{ wch: 5 }, { wch: 28 }].concat(new Array(qCount).fill({ wch: 5 }), [{ wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 15 }, { wch: 15 }]);

    // --- SHEET 1: 1_IDENTITAS (sel C16 = KKTP, C17 = Pengayaan, F6..F14 terhubung ke 2_ANALISIS_PG) ---
    var refPg = "'2_ANALISIS_PG'!";
    var aoa1 = [
      [''],
      ['APLIKASI ANALISIS BUTIR SOAL, REMEDIAL & PENGAYAAN — KURIKULUM MERDEKA (2026/2027)'],
      [],
      [],
      ['A. IDENTITAS & PENGATURAN', '', '', '', 'B. RINGKASAN HASIL KELAS (OTOMATIS)', ''],
      ['Nama Satuan Pendidikan', '', id.sekolah || '-', '', 'Jumlah Soal PG Aktif', { t: 'n', f: refPg + '$' + lB + '$7', v: sm.pgCount || 0 }],
      ['Mata Pelajaran', '', id.mapel || '-', '', 'Jumlah Peserta Didik Terisi', rows.length ? { t: 'n', f: 'COUNTA(' + refPg + '$B$' + rStuStart + ':$B$' + rStuEnd + ')', v: sm.studentCount || 0 } : 0],
      ['Kelas / Fase', '', id.kelasFase || '-', '', 'Rata-Rata Nilai Kelas', { t: 'n', f: refPg + lTl + rStat[0], v: Number(num(sm.mean, 1)), z: '0.0' }],
      ['Semester / Tahun Pelajaran', '', id.semTp || '-', '', 'Nilai Tertinggi', { t: 'n', f: refPg + lTl + rStat[1], v: Number(num(sm.max, 1)), z: '0.0' }],
      ['Jenis Asesmen', '', id.jenisAsesmen || '-', '', 'Nilai Terendah', { t: 'n', f: refPg + lTl + rStat[2], v: Number(num(sm.min, 1)), z: '0.0' }],
      ['Tanggal Pelaksanaan', '', tglTxt, '', 'Jumlah Siswa TUNTAS', { t: 'n', f: refPg + lTl + rStat[3], v: sm.tuntas || 0 }],
      ['Nama Guru Mata Pelajaran', '', id.guru || '-', '', 'Jumlah Siswa REMEDIAL', { t: 'n', f: refPg + lTl + rStat[4], v: sm.remedial || 0 }],
      ['NIP / NBM Guru', '', id.nipGuru || '-', '', 'Jumlah Siswa PENGAYAAN', rows.length ? { t: 'n', f: 'COUNTIF(' + refPg + tRange + ',"PENGAYAAN")', v: sm.pengayaan || 0 } : 0],
      ['Nama Kepala Sekolah', '', id.kepsek || '-', '', 'Persentase Ketuntasan Klasikal', { t: 'n', f: refPg + lTl + rStat[5], v: sm.studentCount ? (sm.tuntas / sm.studentCount) : 0, z: '0.0%' }],
      ['NIP / NBM Kepala Sekolah', '', id.nipKepsek || '-', '', '', ''],
      ['KKTP (Batas Minimal Tuntas)', '', kktp, '', '', ''],
      ['Batas Minimal Pengayaan', '', pengMin, '', '', '']
    ];
    var ws1 = XLSX.utils.aoa_to_sheet(aoa1);
    ws1['!merges'] = [{ s: { r: 1, c: 0 }, e: { r: 1, c: 5 } }];
    for (var r1i = 5; r1i <= 16; r1i++) ws1['!merges'].push({ s: { r: r1i, c: 0 }, e: { r: r1i, c: 1 } });
    ws1['!cols'] = [{ wch: 22 }, { wch: 12 }, { wch: 32 }, { wch: 4 }, { wch: 30 }, { wch: 16 }];

    // --- SHEET 3: 3_PROGRAM_REMEDIAL ---
    var aoa3 = [
      ['PROGRAM & DAFTAR PELAKSANAAN REMEDIAL (OTOMATIS DARI ANALISIS SOAL)'],
      ['Satuan Pendidikan : ' + (id.sekolah || '-'), '', '', 'Mata Pelajaran : ' + (id.mapel || '-'), '', '', '', ''],
      ['Kelas / Fase : ' + (id.kelasFase || '-') + ' | KKTP : ' + kktp, '', '', 'Jenis Asesmen : ' + (id.jenisAsesmen || '-'), '', '', '', ''],
      [],
      ['No', 'Nama Peserta Didik', 'Nilai Awal', 'TP / Materi yang Belum Dikuasai', 'Bentuk Pembelajaran Remedial', 'Nilai Remedial', 'Nilai Akhir', 'Keterangan']
    ];
    var rRemStart = 6;
    if (remRows.length) {
      remRows.forEach(function (r, idx) {
        var rn = rRemStart + idx;
        var hasRemScore = r.nilaiRemedial !== '' && r.nilaiRemedial !== undefined && r.nilaiRemedial !== null && !isNaN(Number(r.nilaiRemedial));
        var finFormula = capKkm
          ? ('IF(F' + rn + '="",C' + rn + ',MAX(C' + rn + ',MIN(\'1_IDENTITAS\'!$C$16,F' + rn + ')))')
          : ('IF(F' + rn + '="",C' + rn + ',MAX(C' + rn + ',F' + rn + '))');
        aoa3.push([
          idx + 1,
          r.nama + (r.kelas ? ' (' + r.kelas + ')' : ''),
          Number(num(r.nilaiAwal, 1)),
          r.tpBelumDikuasai || '-',
          r.bentuk || '',
          hasRemScore ? Number(r.nilaiRemedial) : '',
          { t: 'n', f: finFormula, v: Number(num(r.nilaiAkhir, 1)), z: '0.0' },
          { t: 's', f: 'IF(G' + rn + '>=\'1_IDENTITAS\'!$C$16,"TUNTAS","BELUM TUNTAS")', v: r.status || 'BELUM TUNTAS' }
        ]);
      });
    } else {
      aoa3.push(['-', 'Tidak ada peserta di bawah KKTP', '', '', '', '', '', 'TUNTAS']);
    }
    aoa3.push([]);
    aoa3.push(['Mengetahui,', '', '', '', '', (id.kota ? id.kota + ', ' : '') + tglTxt, '', '']);
    aoa3.push(['Kepala Sekolah,', '', '', '', '', 'Guru Mata Pelajaran,', '', '']);
    aoa3.push([]);
    aoa3.push([]);
    aoa3.push([id.kepsek || '-', '', '', '', '', id.guru || '-', '', '']);
    aoa3.push(['NIP/NBM. ' + (id.nipKepsek || '-'), '', '', '', '', 'NIP/NBM. ' + (id.nipGuru || '-'), '', '']);
    var ws3 = XLSX.utils.aoa_to_sheet(aoa3);
    ws3['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }];
    ws3['!cols'] = [{ wch: 5 }, { wch: 28 }, { wch: 11 }, { wch: 32 }, { wch: 26 }, { wch: 14 }, { wch: 12 }, { wch: 16 }];

    // --- SHEET 4: 4_PROGRAM_PENGAYAAN ---
    var aoa4 = [
      ['PROGRAM & DAFTAR PELAKSANAAN PENGAYAAN (OTOMATIS DARI ANALISIS SOAL)'],
      ['Satuan Pendidikan : ' + (id.sekolah || '-'), '', 'Mata Pelajaran : ' + (id.mapel || '-'), '', '', ''],
      ['Kelas / Fase : ' + (id.kelasFase || '-') + ' | Batas Pengayaan >= ' + pengMin, '', 'Jenis Asesmen : ' + (id.jenisAsesmen || '-'), '', '', ''],
      [],
      ['No', 'Nama Peserta Didik', 'Nilai Asesmen', 'Bentuk Kegiatan Pengayaan (Proyek / HOTS / Tutor Sebaya)', 'Produk / Hasil Pengayaan', 'Catatan / Apresiasi Guru']
    ];
    if (enrRows.length) {
      enrRows.forEach(function (r, idx) {
        aoa4.push([idx + 1, r.nama + (r.kelas ? ' (' + r.kelas + ')' : ''), Number(num(r.nilai, 1)), r.kegiatan || '', r.produk || '', r.catatan || '']);
      });
    } else {
      aoa4.push(['-', 'Belum ada peserta mencapai batas pengayaan', '', '', '', '']);
    }
    aoa4.push([]);
    aoa4.push(['Mengetahui,', '', '', (id.kota ? id.kota + ', ' : '') + tglTxt, '', '']);
    aoa4.push(['Kepala Sekolah,', '', '', 'Guru Mata Pelajaran,', '', '']);
    aoa4.push([]);
    aoa4.push([]);
    aoa4.push([id.kepsek || '-', '', '', id.guru || '-', '', '']);
    aoa4.push(['NIP/NBM. ' + (id.nipKepsek || '-'), '', '', 'NIP/NBM. ' + (id.nipGuru || '-'), '', '']);
    var ws4 = XLSX.utils.aoa_to_sheet(aoa4);
    ws4['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
    ws4['!cols'] = [{ wch: 5 }, { wch: 28 }, { wch: 14 }, { wch: 32 }, { wch: 26 }, { wch: 28 }];

    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws1, '1_IDENTITAS');
    XLSX.utils.book_append_sheet(wb, ws2, '2_ANALISIS_PG');
    XLSX.utils.book_append_sheet(wb, ws3, '3_PROGRAM_REMEDIAL');
    XLSX.utils.book_append_sheet(wb, ws4, '4_PROGRAM_PENGAYAAN');
    return wb;
  }

  /** Membangun HTML cetak/PDF resmi 4 bagian sesuai format Kurikulum Merdeka 2026 + kop & tanda tangan. */
  function buildPrintHtml(m, opts) {
    opts = opts || {};
    var id = m.ident || {}, sm = m.summary || {}, keys = m.keys || [], rows = m.rows || [];
    var remRows = m.remedialRows || [], enrRows = m.enrichmentRows || [];
    var tglTxt = formatDateId(id.tglIso || id.tglDisplay);
    var kop = opts.kopHtml || '';
    var sig = opts.sigHtml || (
      '<table class="sig-t" style="width:100%;table-layout:fixed;border:0;border-collapse:collapse;margin-top:16px;font-size:11px;break-inside:avoid"><colgroup><col style="width:30mm"><col><col></colgroup><tr>' +
      '<td style="border:0;width:30mm;padding:0">&nbsp;</td>' +
      '<td style="border:0;vertical-align:top;padding:0 10px 0 0">Mengetahui,<br>Kepala Sekolah<div style="height:62px"></div><b><u>' + esc(id.kepsek || '................................') + '</u></b><br>NIP/NBM. ' + esc(id.nipKepsek || '-') + '</td>' +
      '<td style="border:0;vertical-align:top;padding:0 0 0 8px"><span class="ub-sig-date" data-city="' + esc(id.kota ? id.kota + ', ' : '') + '">' + esc(id.kota ? id.kota + ', ' : '') + esc(tglTxt) + '</span><br>Guru Mata Pelajaran<div style="height:62px"></div><b><u>' + esc(id.guru || '................................') + '</u></b><br>NIP/NBM. ' + esc(id.nipGuru || '-') + '</td>' +
      '</tr></table>'
    );
    var hdrLine = '<div style="font-size:11px;margin:6px 0 8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">' +
      '<span><b>Satuan Pendidikan:</b> ' + esc(id.sekolah || '-') + ' · <b>Kelas/Fase:</b> ' + esc(id.kelasFase || '-') + '</span>' +
      '<span><b>Mapel:</b> ' + esc(id.mapel || '-') + ' · <b>Asesmen:</b> ' + esc(id.jenisAsesmen || '-') + ' (' + esc(id.semTp || '-') + ')</span>' +
      '<span><b>KKTP:</b> ' + esc(id.kktp || 75) + ' · <b>Pengayaan:</b> &ge; ' + esc(id.pengayaanMin || 90) + '</span></div>';

    var s1 = kop + '<div style="text-align:center;font-weight:800;font-size:13px;background:#0f294a;color:#fff;padding:6px">1. IDENTITAS & RINGKASAN HASIL KELAS (KURIKULUM MERDEKA 2026/2027)</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">' +
      '<table><thead><tr><th colspan="2">A. IDENTITAS & PENGATURAN</th></tr></thead><tbody>' +
      [
        ['Nama Satuan Pendidikan', id.sekolah], ['Mata Pelajaran', id.mapel], ['Kelas / Fase', id.kelasFase],
        ['Semester / Tahun Pelajaran', id.semTp], ['Jenis Asesmen', id.jenisAsesmen], ['Tanggal Pelaksanaan', tglTxt],
        ['Guru Mata Pelajaran', (id.guru || '-') + (id.nipGuru ? ' (NIP/NBM. ' + id.nipGuru + ')' : '')],
        ['Kepala Sekolah', (id.kepsek || '-') + (id.nipKepsek ? ' (NIP/NBM. ' + id.nipKepsek + ')' : '')],
        ['KKTP / Batas Pengayaan', (id.kktp || 75) + ' / >= ' + (id.pengayaanMin || 90)]
      ].map(function (r) { return '<tr><td style="width:44%">' + esc(r[0]) + '</td><td><b>' + esc(r[1] || '-') + '</b></td></tr>'; }).join('') +
      '</tbody></table>' +
      '<table><thead><tr><th colspan="2">B. RINGKASAN HASIL KELAS (OTOMATIS)</th></tr></thead><tbody>' +
      [
        ['Jumlah Soal PG Aktif', sm.pgCount || 0], ['Jumlah Peserta Didik Terisi', sm.studentCount || 0],
        ['Rata-Rata Nilai Kelas', num(sm.mean, 1)], ['Nilai Tertinggi / Terendah', num(sm.max, 1) + ' / ' + num(sm.min, 1)],
        ['Jumlah Siswa TUNTAS', sm.tuntas || 0], ['Jumlah Siswa REMEDIAL', sm.remedial || 0],
        ['Jumlah Siswa PENGAYAAN', sm.pengayaan || 0], ['Persentase Ketuntasan Klasikal', num(sm.classicalPct, 1) + '%']
      ].map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td style="text-align:center"><b>' + esc(r[1]) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';

    var s2 = keys.length ? ('<div style="page-break-before:always"></div><div style="text-align:center;font-weight:800;font-size:13px;background:#0f294a;color:#fff;padding:6px">2. ANALISIS BUTIR SOAL PILIHAN GANDA & KETUNTASAN BELAJAR</div>' +
      hdrLine + '<table style="font-size:9.5px"><thead><tr><th style="width:24px">No</th><th style="min-width:120px">Nama Peserta Didik</th>' +
      keys.map(function (q) { return '<th style="text-align:center;width:20px">' + q.no + '</th>'; }).join('') +
      '<th>B</th><th>S</th><th>Nilai</th><th>Status KKTP</th><th>Tindak Lanjut</th></tr></thead><tbody>' +
      '<tr style="background:#fef9c3;font-weight:700"><td></td><td>KUNCI JAWABAN</td>' +
      keys.map(function (q) { return '<td style="text-align:center">' + esc(q.key) + '</td>'; }).join('') +
      '<td style="text-align:center">' + keys.length + '</td><td style="text-align:center">-</td><td style="text-align:center">100</td><td style="text-align:center">KKTP ' + esc(id.kktp || 75) + '</td><td style="text-align:center">Otomatis</td></tr>' +
      rows.map(function (r, idx) {
        return '<tr><td style="text-align:center">' + (idx + 1) + '</td><td>' + esc(r.nama) + '</td>' +
          (r.pgAns || []).map(function (a, qi) {
            var bg = a === '-' || !a ? '#fff' : (r.pgOk && r.pgOk[qi] ? '#dcfce7' : '#fee2e2');
            return '<td style="text-align:center;background:' + bg + '">' + esc(a || '-') + '</td>';
          }).join('') +
          '<td style="text-align:center">' + r.pgBenar + '</td><td style="text-align:center">' + r.pgSalah + '</td><td style="text-align:center"><b>' + num(r.nilaiAwal, 1) + '</b></td>' +
          '<td style="text-align:center">' + esc(r.statusKktp) + '</td><td style="text-align:center"><b>' + esc(r.tindakLanjut) + '</b></td></tr>';
      }).join('') +
      [
        ['Jumlah Menjawab Benar', function (q) { return q.rightCount; }, 'Rata-Rata Nilai', num(sm.mean, 1)],
        ['Jumlah Menjawab Salah', function (q) { return q.wrongCount; }, 'Nilai Tertinggi', num(sm.max, 1)],
        ['Indeks Kesukaran (P = B/JS)', function (q) { return num(q.p, 2); }, 'Nilai Terendah', num(sm.min, 1)],
        ['Kategori Kesukaran', function (q) { return q.pCat; }, 'Siswa Tuntas', sm.tuntas || 0],
        ['Persentase Benar (%)', function (q) { return q.pct + '%'; }, 'Siswa Remedial', sm.remedial || 0],
        ['Rekomendasi Butir Soal', function (q) { return q.recKm; }, 'Ketuntasan Klasikal', num(sm.classicalPct, 1) + '%']
      ].map(function (sr) {
        return '<tr style="background:#f8fafc"><td colspan="2"><b>' + sr[0] + '</b></td>' +
          keys.map(function (q) { return '<td style="text-align:center">' + esc(sr[1](q)) + '</td>'; }).join('') +
          '<td colspan="3"></td><td style="text-align:center"><b>' + sr[2] + '</b></td><td style="text-align:center"><b>' + sr[3] + '</b></td></tr>';
      }).join('') + '</tbody></table>') : '';

    var s3 = '<div style="page-break-before:always"></div>' + kop +
      '<div style="text-align:center;font-weight:800;font-size:13px;background:#0f294a;color:#fff;padding:6px">3. PROGRAM & DAFTAR PELAKSANAAN REMEDIAL</div>' +
      hdrLine + '<table style="font-size:10.5px"><thead><tr><th style="width:28px">No</th><th>Nama Peserta Didik</th><th>Nilai Awal</th><th>TP / Materi yang Belum Dikuasai</th><th>Bentuk Pembelajaran Remedial</th><th>Nilai Remedial</th><th>Nilai Akhir</th><th>Keterangan</th></tr></thead><tbody>' +
      (remRows.length ? remRows.map(function (r, idx) {
        return '<tr><td style="text-align:center">' + (idx + 1) + '</td><td><b>' + esc(r.nama) + '</b>' + (r.kelas ? ' (' + esc(r.kelas) + ')' : '') + '</td><td style="text-align:center">' + num(r.nilaiAwal, 1) + '</td><td>' + esc(r.tpBelumDikuasai || '-') + '</td><td>' + esc(r.bentuk || '-') + '</td><td style="text-align:center">' + (r.nilaiRemedial === '' || r.nilaiRemedial === undefined ? '-' : num(r.nilaiRemedial, 1)) + '</td><td style="text-align:center"><b>' + num(r.nilaiAkhir, 1) + '</b></td><td style="text-align:center"><b>' + esc(r.status) + '</b></td></tr>';
      }).join('') : '<tr><td colspan="8" style="text-align:center">Tidak ada peserta remedial.</td></tr>') +
      '</tbody></table>' + sig;

    var s4 = '<div style="page-break-before:always"></div>' + kop +
      '<div style="text-align:center;font-weight:800;font-size:13px;background:#0f294a;color:#fff;padding:6px">4. PROGRAM & DAFTAR PELAKSANAAN PENGAYAAN</div>' +
      hdrLine + '<table style="font-size:10.5px"><thead><tr><th style="width:28px">No</th><th>Nama Peserta Didik</th><th>Nilai Asesmen</th><th>Bentuk Kegiatan Pengayaan</th><th>Produk / Hasil Pengayaan</th><th>Catatan / Apresiasi Guru</th></tr></thead><tbody>' +
      (enrRows.length ? enrRows.map(function (r, idx) {
        return '<tr><td style="text-align:center">' + (idx + 1) + '</td><td><b>' + esc(r.nama) + '</b>' + (r.kelas ? ' (' + esc(r.kelas) + ')' : '') + '</td><td style="text-align:center"><b>' + num(r.nilai, 1) + '</b></td><td>' + esc(r.kegiatan || '-') + '</td><td>' + esc(r.produk || '-') + '</td><td>' + esc(r.catatan || '-') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" style="text-align:center">Belum ada peserta mencapai batas pengayaan.</td></tr>') +
      '</tbody></table>' + sig;

    return s1 + s2 + s3 + s4;
  }

  global.SEAnalisisKM = {
    formatDateId: formatDateId,
    dateToIso: dateToIso,
    renderTabs: renderTabs,
    buildWorkbook: buildWorkbook,
    buildPrintHtml: buildPrintHtml,
    REMEDIAL_FORMS: REMEDIAL_FORMS,
    ENRICH_FORMS: ENRICH_FORMS
  };
})(window);
