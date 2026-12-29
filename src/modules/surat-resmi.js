/**
 * SIM Sekolah Pro × 26. SmartEdu One — Modul Persuratan Resmi Nasional (Tata Naskah Dinas)
 * Acuan: Permendikbudristek No. 23/2024, Perka ANRI No. 5/2021, Permendagri No. 1/2023 & 83/2022
 * Mendukung kode klasifikasi daerah (421.3) maupun nasional (400.3.*), pola & nomor surat kustom
 * sesuai kebijakan sekolah, 10 template naskah dinas dinamis, Word (.doc), PDF A4/F4 + QR,
 * Buku Agenda Surat Keluar/Masuk, serta Cetak Lembar E-Disposisi Resmi.
 */
(function (global) {
  'use strict';

  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

  var CLASSIFICATION_PRESETS = [
    { code: '400.3.5', label: '400.3.5 — SMP / Pendidikan Dasar-Menengah (Nasional)' },
    { code: '400.3.3', label: '400.3.3 — SD / Sekolah Dasar (Nasional)' },
    { code: '400.3.8', label: '400.3.8 — Pendidik & Tenaga Kependidikan (GTK)' },
    { code: '400.3.10', label: '400.3.10 — Kesiswaan, Beasiswa & Ekstrakurikuler' },
    { code: '421.3', label: '421.3 — Pendidikan Menengah / SMP (Kode Daerah)' },
    { code: '421.2', label: '421.2 — Pendidikan Dasar / SD (Kode Daerah)' },
    { code: '422.1', label: '422.1 — Administrasi Siswa / PPDB / Mutasi' },
    { code: '005', label: '005 — Undangan Rapat / Kegiatan Resmi' },
    { code: '800', label: '800 — Kepegawaian & Surat Tugas Dinas' },
    { code: '900', label: '900 — Keuangan / Dana BOS / Administrasi' },
    { code: 'CUSTOM', label: 'Isi Kode Sendiri (Kebijakan Sekolah)...' }
  ];

  var SIFAT_LIST = ['Biasa', 'Penting', 'Segera', 'Sangat Segera', 'Rahasia'];

  var DISP_INSTRUCTIONS = [
    'Tindak lanjuti / Proses segera',
    'Jadwalkan & siapkan pelaksanaan',
    'Koordinasikan dengan unit terkait',
    'Hadiri / Wakili Kepala Sekolah',
    'Teliti & beri masukan tertulis',
    'Untuk diketahui & diarsipkan'
  ];

  var DEFAULT_LETTER_SETTINGS = {
    instansiInduk: '',
    bidangDinas: 'DINAS PENDIDIKAN',
    defaultClassCode: '400.3.5',
    schoolMailCode: '',
    numberPattern: '{SEQ}/{KLAS}/{KODE}/{BLN}/{THN}',
    phone: '',
    email: '',
    website: '',
    postalCode: ''
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function todayIso() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function formatLongDateId(isoOrDate) {
    var d;
    if (isoOrDate instanceof Date) d = isoOrDate;
    else if (typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(isoOrDate.trim())) {
      var p = isoOrDate.trim().slice(0, 10).split('-');
      d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    } else d = new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatDayDateId(iso) {
    var d;
    if (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso.trim())) {
      var p = iso.trim().slice(0, 10).split('-');
      d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    } else d = new Date();
    if (isNaN(d.getTime())) d = new Date();
    return HARI[d.getDay()] + ', ' + formatLongDateId(d);
  }

  function buildQrSvg(text, size) {
    if (global.SimStore && typeof global.SimStore.buildQrMatrixSvg === 'function') {
      return global.SimStore.buildQrMatrixSvg(text, size || 64);
    }
    if (typeof global.qrcode === 'function') {
      try {
        var qr = global.qrcode(0, 'M');
        qr.addData(String(text || 'SIM'));
        qr.make();
        return qr.createSvgTag(Math.max(2, Math.floor((size || 64) / qr.getModuleCount())), 1);
      } catch (e) {}
    }
    return '<div style="width:' + (size || 64) + 'px;height:' + (size || 64) + 'px;border:1px solid #94a3b8;display:grid;place-items:center;font-size:9px;font-family:monospace">QR</div>';
  }

  function buildLetterNumber(opts) {
    opts = opts || {};
    var seqNum = Math.max(1, Number(opts.seq) || 1);
    var seq = String(seqNum).padStart(3, '0');
    var klas = String(opts.classCode || '400.3.5').trim() || '400.3.5';
    var kode = String(opts.schoolMailCode || 'SEKOLAH').trim() || 'SEKOLAH';
    var d = opts.dateIso && /^\d{4}-\d{2}-\d{2}/.test(opts.dateIso)
      ? new Date(Number(opts.dateIso.slice(0, 4)), Number(opts.dateIso.slice(5, 7)) - 1, Number(opts.dateIso.slice(8, 10)))
      : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var bln = ROMAN_MONTHS[d.getMonth()] || 'I';
    var blnNum = String(d.getMonth() + 1).padStart(2, '0');
    var thn = String(d.getFullYear());
    var pat = String(opts.pattern || DEFAULT_LETTER_SETTINGS.numberPattern).trim() || DEFAULT_LETTER_SETTINGS.numberPattern;
    return pat
      .replace(/\{SEQ\}/gi, seq)
      .replace(/\{KLAS\}/gi, klas)
      .replace(/\{KODE\}/gi, kode)
      .replace(/\{BLN\}/gi, bln)
      .replace(/\{MM\}/gi, blnNum)
      .replace(/\{THN\}/gi, thn);
  }

  function defaultSchoolCode(school) {
    var s = school || {};
    if (s.schoolMailCode) return s.schoolMailCode;
    if (s.npsn && String(s.npsn).trim() && String(s.npsn).trim() !== '-') return String(s.npsn).trim();
    var nm = String(s.schoolName || 'SEKOLAH').replace(/[^A-Za-z0-9\s]/g, ' ').trim().split(/\s+/);
    return nm.map(function (w) { return /^\d+$/.test(w) ? w : w.charAt(0).toUpperCase(); }).join('').slice(0, 10) || 'SEKOLAH';
  }

  function nextLetterSeq(letters, fallbackSeq) {
    var maxSeq = 0;
    (letters || []).forEach(function (l) {
      var n = Number(l && l.seq);
      if (!isNaN(n) && n > maxSeq) maxSeq = n;
    });
    return Math.max(Number(fallbackSeq) || 1, maxSeq + 1);
  }

  function nextAgendaNo(dispositions, dateIso) {
    var d = dateIso && /^\d{4}-\d{2}/.test(dateIso) ? dateIso.slice(0, 7).replace('-', '') : (todayIso().slice(0, 7).replace('-', ''));
    var maxNum = 0;
    (dispositions || []).forEach(function (item) {
      var m = String((item && item.agendaNo) || '').match(/(\d+)$/);
      if (m) {
        var n = Number(m[1]);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    });
    return 'AGD-' + d + '-' + String(maxNum + 1).padStart(3, '0');
  }

  function brText(txt) {
    return esc(txt || '').replace(/\r?\n/g, '<br>');
  }

  function buildMetaHeaderBlock(d) {
    return '<table style="width:100%;border:0;border-collapse:collapse;margin-bottom:14px;font-size:11pt;line-height:1.45">' +
      '<tr><td style="width:56%;border:0;padding:0;vertical-align:top">' +
      '<table style="width:100%;border:0;border-collapse:collapse">' +
      '<tr><td style="width:82px;border:0;padding:1px 0">Nomor</td><td style="width:12px;border:0;padding:1px 0">:</td><td style="border:0;padding:1px 0"><strong>' + esc(d.mailNumber || '-') + '</strong></td></tr>' +
      '<tr><td style="border:0;padding:1px 0">Sifat</td><td style="border:0;padding:1px 0">:</td><td style="border:0;padding:1px 0">' + esc(d.sifat || 'Biasa') + '</td></tr>' +
      '<tr><td style="border:0;padding:1px 0">Lampiran</td><td style="border:0;padding:1px 0">:</td><td style="border:0;padding:1px 0">' + esc(d.lampiran || '-') + '</td></tr>' +
      '<tr><td style="border:0;padding:1px 0">Hal</td><td style="border:0;padding:1px 0">:</td><td style="border:0;padding:1px 0"><strong>' + esc(d.subject || '-') + '</strong></td></tr>' +
      '</table></td>' +
      '<td style="width:44%;border:0;padding:0 0 0 18px;vertical-align:top">' +
      '<div>' + esc((d.cityPrefix ? d.cityPrefix + ', ' : '') + formatLongDateId(d.dateIso)) + '</div>' +
      '<div style="margin-top:10px">Kepada<br>Yth. <strong>' + esc(d.recipient || 'Bapak/Ibu') + '</strong><br>' +
      (d.recipientPlace ? 'di ' + esc(d.recipientPlace) : 'di Tempat') + '</div>' +
      '</td></tr></table>';
  }

  function buildTitledHeaderBlock(titleText, mailNumber) {
    return '<div style="text-align:center;margin:6px 0 14px">' +
      '<div style="font-size:12.5pt;font-weight:800;text-decoration:underline;letter-spacing:.03em;text-transform:uppercase">' + esc(titleText) + '</div>' +
      '<div style="font-size:10.5pt;margin-top:2px">Nomor: <strong>' + esc(mailNumber || '-') + '</strong></div>' +
      '</div>';
  }

  function kvTable(rows) {
    return '<table style="width:100%;border:0;border-collapse:collapse;margin:8px 0 12px 14px;font-size:11pt;line-height:1.48">' +
      rows.map(function (r) {
        return '<tr><td style="width:175px;border:0;padding:2px 0;vertical-align:top">' + esc(r[0]) + '</td>' +
          '<td style="width:14px;border:0;padding:2px 0;vertical-align:top">:</td>' +
          '<td style="border:0;padding:2px 0;vertical-align:top">' + (r[2] ? r[1] : esc(r[1] || '-')) + '</td></tr>';
      }).join('') + '</table>';
  }

  function ccBlock(ccText) {
    var lines = String(ccText || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return '';
    return '<div style="margin-top:14px;font-size:9.8pt;line-height:1.4"><strong>Tembusan:</strong><ol style="margin:3px 0 0 18px;padding:0">' +
      lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol></div>';
  }

  var LETTER_TEMPLATES = [
    {
      id: 'undangan',
      name: 'Surat Undangan Resmi',
      cat: 'Persuratan Umum',
      paper: 'A4',
      defaultClass: '005',
      defaultSifat: 'Penting',
      defaultPerihal: 'Undangan Rapat Koordinasi / Pertemuan Wali Murid',
      signerMode: 'single_kepsek',
      defaults: function () {
        return {
          recipient: 'Bapak/Ibu Orang Tua/Wali Peserta Didik',
          recipientPlace: 'Tempat',
          lampiran: '-',
          pembuka: 'Dengan hormat,\nSehubungan dengan agenda program sekolah Tahun Pelajaran berjalan, kami mengharap kehadiran Bapak/Ibu pada:',
          eventDate: todayIso(),
          eventTime: '08.00 WIB s.d. selesai',
          eventPlace: 'Aula Pertemuan Sekolah',
          eventAgenda: 'Rapat Koordinasi Program Akademik & Pembinaan Peserta Didik',
          penutup: 'Mengingat pentingnya acara tersebut, dimohon hadir tepat pada waktunya. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.',
          ccText: '1. Komite Sekolah\n2. Arsip'
        };
      },
      fields: [
        { k: 'eventDate', l: 'Hari / Tanggal Acara', t: 'date' },
        { k: 'eventTime', l: 'Waktu / Pukul', ph: '08.00 WIB s.d. selesai' },
        { k: 'eventPlace', l: 'Tempat Acara', ph: 'Aula / Ruang Rapat' },
        { k: 'eventAgenda', l: 'Acara / Pokok Bahasan', full: 1 },
        { k: 'pembuka', l: 'Paragraf Pembuka', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Paragraf Penutup', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d) {
        var html = buildMetaHeaderBlock(d);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">' + brText(d.pembuka) + '</p>';
        html += kvTable([
          ['Hari / Tanggal', formatDayDateId(d.eventDate)],
          ['Waktu', d.eventTime || '-'],
          ['Tempat', d.eventPlace || '-'],
          ['Acara', '<strong>' + esc(d.eventAgenda || '-') + '</strong>', true]
        ]);
        html += '<p style="text-indent:28px;text-align:justify;margin:8px 0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'ket_aktif',
      name: 'Surat Keterangan Siswa Aktif',
      cat: 'Kesiswaan',
      paper: 'A4',
      defaultClass: '400.3.10',
      defaultSifat: 'Biasa',
      defaultPerihal: 'Surat Keterangan Peserta Didik Aktif',
      signerMode: 'single_kepsek',
      usesStudent: true,
      defaults: function (ctx) {
        var sch = ctx.school || {};
        return {
          recipient: 'Instansi / Pihak Pemohon',
          recipientPlace: 'Tempat',
          lampiran: '-',
          targetName: '',
          targetNis: '',
          targetBirth: '-',
          targetClass: '-',
          parentName: '-',
          keperluan: 'Kelengkapan administrasi pengajuan Beasiswa PIP / Lomba Akademik / Keperluan Sekolah Tahun Pelajaran ' + (sch.academicYear || '2026/2027') + '.',
          penutup: 'Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.',
          ccText: 'Arsip Tata Usaha'
        };
      },
      fields: [
        { k: 'targetName', l: 'Nama Peserta Didik' },
        { k: 'targetNis', l: 'NIS / NISN' },
        { k: 'targetBirth', l: 'Tempat, Tanggal Lahir', ph: 'Mojokerto, 12 Agustus 2012' },
        { k: 'targetClass', l: 'Kelas / Tingkat' },
        { k: 'parentName', l: 'Nama Orang Tua / Wali' },
        { k: 'keperluan', l: 'Keterangan / Keperluan', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Penutup Surat', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d, ctx) {
        var sch = ctx.school || {};
        var html = buildTitledHeaderBlock('SURAT KETERANGAN PESERTA DIDIK AKTIF', d.mailNumber);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">Yang bertanda tangan di bawah ini, Kepala ' + esc(sch.schoolName || 'Satuan Pendidikan') + ' menerangkan dengan sebenarnya bahwa:</p>';
        html += kvTable([
          ['Nama Lengkap', '<strong>' + esc(d.targetName || '-') + '</strong>', true],
          ['NIS / NISN', d.targetNis || '-'],
          ['Tempat, Tgl Lahir', d.targetBirth || '-'],
          ['Kelas / Rombel', d.targetClass || '-'],
          ['Nama Orang Tua/Wali', d.parentName || '-']
        ]);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">Adalah benar peserta didik yang terdaftar aktif belajar pada ' + esc(sch.schoolName || 'sekolah kami') + ' Tahun Pelajaran ' + esc(sch.academicYear || '2026/2027') + '. Surat keterangan ini diterbitkan untuk keperluan:</p>';
        html += '<p style="margin:0 0 10px 28px;font-style:italic">' + brText(d.keperluan) + '</p>';
        html += '<p style="text-indent:28px;text-align:justify;margin:0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'mutasi',
      name: 'Surat Keterangan Pindah Sekolah / Mutasi',
      cat: 'Kesiswaan',
      paper: 'A4',
      defaultClass: '422.1',
      defaultSifat: 'Biasa',
      defaultPerihal: 'Surat Keterangan Pindah / Mutasi Peserta Didik',
      signerMode: 'single_kepsek',
      usesStudent: true,
      defaults: function () {
        return {
          recipient: 'Kepala Sekolah Tujuan / Orang Tua Wali',
          recipientPlace: 'Tempat',
          lampiran: '1 (satu) berkas Rapor & Kelengkapan Dapodik',
          targetName: '',
          targetNis: '',
          targetBirth: '-',
          targetClass: '-',
          parentName: '-',
          targetSchool: 'SMP Negeri / Swasta Tujuan',
          reason: 'Mengikuti perpindahan tugas / domisili orang tua',
          penutup: 'Sesuai permohonan orang tua/wali, peserta didik tersebut telah menyelesaikan kewajiban administrasi sekolah dan dapat diproses mutasi pada aplikasi Dapodik. Demikian agar dapat dipergunakan sebagaimana mestinya.',
          ccText: '1. Dinas Pendidikan Kab./Kota\n2. Operator Dapodik Sekolah\n3. Arsip Buku Induk'
        };
      },
      fields: [
        { k: 'targetName', l: 'Nama Peserta Didik' },
        { k: 'targetNis', l: 'NIS / NISN' },
        { k: 'targetBirth', l: 'Tempat, Tanggal Lahir' },
        { k: 'targetClass', l: 'Kelas Terakhir' },
        { k: 'parentName', l: 'Nama Orang Tua / Wali' },
        { k: 'targetSchool', l: 'Sekolah Tujuan Mutasi', full: 1 },
        { k: 'reason', l: 'Alasan Pindah / Mutasi', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Keterangan Penutup', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d, ctx) {
        var sch = ctx.school || {};
        var html = buildTitledHeaderBlock('SURAT KETERANGAN PINDAH SEKOLAH (MUTASI)', d.mailNumber);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">Yang bertanda tangan di bawah ini Kepala ' + esc(sch.schoolName || 'Satuan Pendidikan') + ' (NPSN: ' + esc(sch.npsn || '-') + ') menerangkan bahwa:</p>';
        html += kvTable([
          ['Nama Peserta Didik', '<strong>' + esc(d.targetName || '-') + '</strong>', true],
          ['NIS / NISN', d.targetNis || '-'],
          ['Tempat, Tgl Lahir', d.targetBirth || '-'],
          ['Kelas / Semester', (d.targetClass || '-') + ' · Semester ' + (sch.semester || 'Ganjil') + ' TP ' + (sch.academicYear || '2026/2027')],
          ['Nama Orang Tua/Wali', d.parentName || '-'],
          ['Sekolah Tujuan', '<strong>' + esc(d.targetSchool || '-') + '</strong>', true],
          ['Alasan Pindah', d.reason || '-']
        ]);
        html += '<p style="text-indent:28px;text-align:justify;margin:0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'sk_kepsek',
      name: 'Surat Keputusan (SK) Kepala Sekolah',
      cat: 'Keputusan Pimpinan',
      paper: 'F4',
      defaultClass: '400.3.5',
      defaultSifat: 'Penting',
      defaultPerihal: 'Keputusan Kepala Sekolah tentang Penetapan Panitia / Tim Kerja',
      signerMode: 'single_kepsek',
      defaults: function (ctx) {
        var sch = ctx.school || {};
        return {
          recipient: 'Segenap Pendidik & Tenaga Kependidikan Terkait',
          recipientPlace: sch.schoolName || 'Sekolah',
          lampiran: '1 (satu) berkas Susunan Tim',
          skTentang: 'PEMBENTUKAN PANITIA PENYELENGGARA KEGIATAN AKADEMIK & ASESMEN TAHUN PELAJARAN ' + (sch.academicYear || '2026/2027'),
          menimbang: 'a. bahwa untuk menjamin kelancaran, ketertiban, dan akuntabilitas penyelenggaraan kegiatan di ' + (sch.schoolName || 'sekolah') + ', dipandang perlu membentuk Tim Pelaksana;\nb. bahwa pendidik dan tenaga kependidikan yang tercantum dalam lampiran keputusan ini dinilai cakap dan memenuhi syarat.',
          mengingat: '1. Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;\n2. Peraturan Menteri Pendidikan Dasar dan Menengah tentang Standar Isi, Proses, dan Penilaian Kurikulum Nasional;\n3. Keputusan Kepala BSKAP tentang Capaian Pembelajaran Terbaru Tahun 2025;\n4. Rencana Kerja dan Anggaran Sekolah (RKAS) Tahun Berjalan.',
          memutuskan: 'KESATU : Membentuk dan menetapkan Susunan Panitia/Tim Kerja sebagaimana tercantum pada lampiran keputusan ini;\nKEDUA : Menugaskan nama-nama terlampir untuk melaksanakan perencanaan, koordinasi, pelaksanaan, dan pelaporan tertulis kepada Kepala Sekolah;\nKETIGA : Segala biaya yang timbul akibat pelaksanaan keputusan ini dibebankan pada anggaran BOS/RKAS sesuai ketentuan yang berlaku;\nKEEMPAT : Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.',
          lampiranRows: 'Ketua Pelaksana | Wakil Kepala Sekolah | Penanggung Jawab Teknis\nSekretaris | Kepala / Staf Tata Usaha (TAS) | Administrasi & Persuratan\nBendahara | Bendahara BOS Sekolah | Pengelolaan Anggaran & SPJ\nAnggota | Dewan Guru / Wali Kelas | Pelaksana & Dokumentasi',
          ccText: '1. Kepala Dinas Pendidikan Kab./Kota\n2. Pengawas Pembina\n3. Yang bersangkutan & Arsip'
        };
      },
      fields: [
        { k: 'skTentang', l: 'Judul TENTANG (Kapital)', t: 'textarea', full: 1 },
        { k: 'menimbang', l: 'Konsiderans MENIMBANG', t: 'textarea', full: 1 },
        { k: 'mengingat', l: 'Konsiderans MENGINGAT (Dasar Hukum)', t: 'textarea', full: 1 },
        { k: 'memutuskan', l: 'Diktum MEMUTUSKAN / MENETAPKAN', t: 'textarea', full: 1 },
        { k: 'lampiranRows', l: 'Daftar Personel / Tugas (Format: Jabatan | Nama | Tugas per baris)', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d, ctx) {
        var sch = ctx.school || {};
        var html = '<div style="text-align:center;margin:4px 0 12px;line-height:1.35">' +
          '<div style="font-size:11.5pt;font-weight:800">KEPUTUSAN KEPALA ' + esc((sch.schoolName || 'SATUAN PENDIDIKAN').toUpperCase()) + '</div>' +
          '<div style="font-size:10.5pt;font-weight:700">NOMOR: ' + esc(d.mailNumber || '-') + '</div>' +
          '<div style="font-size:10.5pt;font-weight:700;margin-top:8px">TENTANG</div>' +
          '<div style="font-size:11pt;font-weight:800;margin-top:2px">' + esc(d.skTentang || d.subject || '-') + '</div>' +
          '<div style="font-size:10.5pt;font-weight:700;margin-top:8px">KEPALA ' + esc((sch.schoolName || 'SATUAN PENDIDIKAN').toUpperCase()) + ',</div></div>';
        html += '<table style="width:100%;border:0;border-collapse:collapse;font-size:10.5pt;line-height:1.45">' +
          '<tr><td style="width:102px;border:0;padding:4px 0;vertical-align:top"><strong>Menimbang</strong></td><td style="width:14px;border:0;padding:4px 0;vertical-align:top">:</td><td style="border:0;padding:4px 0;text-align:justify">' + brText(d.menimbang) + '</td></tr>' +
          '<tr><td style="border:0;padding:6px 0;vertical-align:top"><strong>Mengingat</strong></td><td style="border:0;padding:6px 0;vertical-align:top">:</td><td style="border:0;padding:6px 0;text-align:justify">' + brText(d.mengingat) + '</td></tr>' +
          '</table>' +
          '<div style="text-align:center;font-weight:800;margin:10px 0 6px;letter-spacing:.08em">MEMUTUSKAN:</div>' +
          '<table style="width:100%;border:0;border-collapse:collapse;font-size:10.5pt;line-height:1.45">' +
          '<tr><td style="width:102px;border:0;padding:4px 0;vertical-align:top"><strong>Menetapkan</strong></td><td style="width:14px;border:0;padding:4px 0;vertical-align:top">:</td><td style="border:0;padding:4px 0;text-align:justify">' + brText(d.memutuskan) + '</td></tr>' +
          '</table>';
        var rows = String(d.lampiranRows || '').split(/\r?\n/).map(function (r) { return r.trim(); }).filter(Boolean);
        if (rows.length) {
          html += '<div style="margin-top:12px"><strong>Lampiran Daftar Personel / Pembagian Tugas:</strong></div>' +
            '<table class="rpt"><thead><tr><th style="width:34px">No</th><th>Jabatan / Peran</th><th>Nama / Unsur</th><th>Keterangan Tugas</th></tr></thead><tbody>' +
            rows.map(function (line, idx) {
              var parts = line.split('|');
              return '<tr><td>' + (idx + 1) + '</td><td>' + esc((parts[0] || '').trim()) + '</td><td><strong>' + esc((parts[1] || '-').trim()) + '</strong></td><td>' + esc((parts[2] || '-').trim()) + '</td></tr>';
            }).join('') + '</tbody></table>';
        }
        return html;
      }
    },
    {
      id: 'surat_tugas',
      name: 'Surat Perintah Tugas (SPT / Surat Tugas)',
      cat: 'Kepegawaian & GTK',
      paper: 'A4',
      defaultClass: '800',
      defaultSifat: 'Segera',
      defaultPerihal: 'Surat Perintah Tugas Mengikuti Kegiatan Dinas',
      signerMode: 'single_kepsek',
      usesStaff: true,
      defaults: function () {
        return {
          recipient: 'Pegawai / Guru yang Ditugaskan',
          recipientPlace: 'Tempat',
          lampiran: '-',
          dasar: 'Surat Undangan / Edaran Dinas Pendidikan Kabupaten/Kota tentang Bimbingan Teknis Implementasi Kurikulum & Digitalisasi Sekolah.',
          assigneeName: '',
          assigneeNip: '-',
          assigneeRank: 'Penata / Guru Ahli',
          assigneeRole: 'Guru / Tenaga Kependidikan',
          tujuanTugas: 'Mengikuti kegiatan Rapat Koordinasi / Bimbingan Teknis / Pendampingan Lomba Dinas',
          hariTanggal: formatDayDateId(todayIso()),
          waktu: '08.00 WIB s.d. selesai',
          tempat: 'Aula Dinas Pendidikan Kabupaten/Kota',
          penutup: 'Demikian Surat Perintah Tugas ini diberikan untuk dilaksanakan dengan penuh tanggung jawab serta melaporkan hasilnya kepada Kepala Sekolah.'
        };
      },
      fields: [
        { k: 'dasar', l: 'DASAR Penugasan', t: 'textarea', full: 1 },
        { k: 'assigneeName', l: 'Nama Pegawai / Guru Ditugaskan' },
        { k: 'assigneeNip', l: 'NIP / NI PPPK / NUPTK' },
        { k: 'assigneeRank', l: 'Pangkat / Golongan' },
        { k: 'assigneeRole', l: 'Jabatan' },
        { k: 'tujuanTugas', l: 'UNTUK (Uraian Tugas)', t: 'textarea', full: 1 },
        { k: 'hariTanggal', l: 'Hari / Tanggal Pelaksanaan' },
        { k: 'waktu', l: 'Pukul / Waktu' },
        { k: 'tempat', l: 'Tempat Pelaksanaan', full: 1 },
        { k: 'penutup', l: 'Kalimat Penutup', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d, ctx) {
        var sch = ctx.school || {};
        var html = buildTitledHeaderBlock('SURAT PERINTAH TUGAS', d.mailNumber);
        html += '<table style="width:100%;border:0;border-collapse:collapse;font-size:11pt;line-height:1.45;margin-bottom:8px">' +
          '<tr><td style="width:92px;border:0;padding:3px 0;vertical-align:top"><strong>Dasar</strong></td><td style="width:14px;border:0;padding:3px 0;vertical-align:top">:</td><td style="border:0;padding:3px 0;text-align:justify">' + brText(d.dasar) + '</td></tr>' +
          '</table>' +
          '<div style="text-align:center;font-weight:800;margin:8px 0 8px;letter-spacing:.06em">MEMERINTAHKAN:</div>' +
          '<div style="margin-bottom:4px"><strong>Kepada:</strong></div>';
        html += kvTable([
          ['Nama', '<strong>' + esc(d.assigneeName || '-') + '</strong>', true],
          ['NIP / NI PPPK', d.assigneeNip || '-'],
          ['Pangkat / Gol.', d.assigneeRank || '-'],
          ['Jabatan', d.assigneeRole || '-'],
          ['Unit Kerja', sch.schoolName || 'Satuan Pendidikan']
        ]);
        html += '<div style="margin:6px 0 4px"><strong>Untuk:</strong></div>';
        html += kvTable([
          ['Maksud Tugas', brText(d.tujuanTugas), true],
          ['Hari / Tanggal', d.hariTanggal || '-'],
          ['Waktu', d.waktu || '-'],
          ['Tempat', d.tempat || '-']
        ]);
        html += '<p style="text-indent:28px;text-align:justify;margin:10px 0 0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'sppd',
      name: 'SPPD (Surat Perjalanan Dinas)',
      cat: 'Kepegawaian & GTK',
      paper: 'F4',
      defaultClass: '900',
      defaultSifat: 'Penting',
      defaultPerihal: 'Surat Perjalanan Dinas (SPPD)',
      signerMode: 'dual_stempel',
      usesStaff: true,
      defaults: function () {
        return {
          recipient: 'Pegawai / Pelaksana Perjalanan Dinas',
          recipientPlace: 'Tempat',
          lampiran: '-',
          assigneeName: '',
          assigneeNip: '-',
          assigneeRank: 'Penata / III.c',
          assigneeRole: 'Guru / Staf TU',
          tingkatBiaya: 'Tingkat C (Perjalanan Dinas Dalam/Luar Daerah)',
          maksud: 'Menghadiri Rapat Kerja / Sosialisasi Dapodik / Verifikasi BOS Dinas Pendidikan',
          alatAngkut: 'Kendaraan Dinas / Angkutan Umum',
          tempatBerangkat: 'Sekolah Asal',
          tempatTujuan: 'Kantor Dinas Pendidikan Kab./Kota',
          lamaHari: '1 (satu) hari',
          tglBerangkat: formatLongDateId(todayIso()),
          tglKembali: formatLongDateId(todayIso()),
          anggaran: 'Dana BOSP / RKAS Tahun Berjalan'
        };
      },
      fields: [
        { k: 'assigneeName', l: 'Nama Pegawai yang Diperintah' },
        { k: 'assigneeNip', l: 'NIP / NI PPPK' },
        { k: 'assigneeRank', l: 'Pangkat / Golongan' },
        { k: 'assigneeRole', l: 'Jabatan / Instansi' },
        { k: 'tingkatBiaya', l: 'Tingkat Biaya Perjalanan' },
        { k: 'alatAngkut', l: 'Alat Angkut yang Dipergunakan' },
        { k: 'tempatBerangkat', l: 'Tempat Berangkat' },
        { k: 'tempatTujuan', l: 'Tempat Tujuan' },
        { k: 'lamaHari', l: 'Lamanya Perjalanan Dinas' },
        { k: 'tglBerangkat', l: 'Tanggal Berangkat' },
        { k: 'tglKembali', l: 'Tanggal Harus Kembali' },
        { k: 'anggaran', l: 'Pembebanan Anggaran (Instansi / Mata Anggaran)' },
        { k: 'maksud', l: 'Maksud Perjalanan Dinas', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d, ctx) {
        var sch = ctx.school || {};
        var html = '<div style="text-align:center;margin:2px 0 10px">' +
          '<div style="font-size:12pt;font-weight:800;text-decoration:underline">SURAT PERJALANAN DINAS (SPPD)</div>' +
          '<div style="font-size:10pt">Nomor: <strong>' + esc(d.mailNumber || '-') + '</strong></div></div>';
        var rows = [
          ['1', 'Pejabat Pembuat Komitmen / Kepala Sekolah', (sch.principalName || '-') + (sch.principalNip ? ' (NIP. ' + sch.principalNip + ')' : '')],
          ['2', 'Nama / NIP Pegawai yang melaksanakan perjalanan', (d.assigneeName || '-') + ' / NIP. ' + (d.assigneeNip || '-')],
          ['3', 'a. Pangkat dan Golongan\nb. Jabatan / Instansi\nc. Tingkat Biaya Perjalanan Dinas', 'a. ' + (d.assigneeRank || '-') + '\nb. ' + (d.assigneeRole || '-') + ' (' + (sch.schoolName || '') + ')\nc. ' + (d.tingkatBiaya || '-')],
          ['4', 'Maksud Perjalanan Dinas', d.maksud || '-'],
          ['5', 'Alat Angkut yang dipergunakan', d.alatAngkut || '-'],
          ['6', 'a. Tempat Berangkat\nb. Tempat Tujuan', 'a. ' + (d.tempatBerangkat || '-') + '\nb. ' + (d.tempatTujuan || '-')],
          ['7', 'a. Lamanya Perjalanan Dinas\nb. Tanggal Berangkat\nc. Tanggal harus kembali', 'a. ' + (d.lamaHari || '-') + '\nb. ' + (d.tglBerangkat || '-') + '\nc. ' + (d.tglKembali || '-')],
          ['8', 'Pembebanan Anggaran:\na. Instansi\nb. Mata Anggaran / Kode Rekening', 'a. ' + (sch.schoolName || '-') + '\nb. ' + (d.anggaran || '-')]
        ];
        html += '<table class="rpt"><tbody>' + rows.map(function (r) {
          return '<tr><td style="width:28px;text-align:center;vertical-align:top">' + r[0] + '</td><td style="width:42%;vertical-align:top">' + brText(r[1]) + '</td><td style="vertical-align:top">' + brText(r[2]) + '</td></tr>';
        }).join('') + '</tbody></table>';
        html += '<table class="rpt" style="margin-top:8px"><tbody>' +
          '<tr><td style="width:50%">I. Berangkat dari: ' + esc(d.tempatBerangkat || '-') + '<br>Pada tanggal: ' + esc(d.tglBerangkat || '-') + '<br>Kepala Sekolah,<br><br><br><strong>' + esc(sch.principalName || '-') + '</strong></td>' +
          '<td style="width:50%">II. Tiba di: ' + esc(d.tempatTujuan || '-') + '<br>Pada tanggal: ' + esc(d.tglBerangkat || '-') + '<br>Pejabat Penerima / Kepala Instansi Tujuan,<br><br><br>(...................................................)</td></tr>' +
          '</tbody></table>';
        return html;
      }
    },
    {
      id: 'pengantar',
      name: 'Surat Pengantar / Permohonan Dinas',
      cat: 'Persuratan Umum',
      paper: 'A4',
      defaultClass: '400.3.5',
      defaultSifat: 'Biasa',
      defaultPerihal: 'Pengiriman Berkas Administrasi / Permohonan Izin Dinas',
      signerMode: 'single_kepsek',
      defaults: function () {
        return {
          recipient: 'Kepala Dinas Pendidikan / Pejabat Terkait',
          recipientPlace: 'Tempat',
          lampiran: '1 (satu) bendel berkas',
          pembuka: 'Dengan hormat,\nBersama surat ini kami sampaikan pengiriman berkas / permohonan administrasi dari satuan pendidikan kami sebagai berikut:',
          daftarItem: 'Laporan Rekapitulasi Data Pokok & Kehadiran | 1 (satu) eks | Disampaikan dengan hormat untuk ditindaklanjuti',
          penutup: 'Demikian surat pengantar / permohonan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.'
        };
      },
      fields: [
        { k: 'pembuka', l: 'Paragraf Pengantar', t: 'textarea', full: 1 },
        { k: 'daftarItem', l: 'Daftar Berkas / Rincian (Format: Jenis Surat/Berkas | Banyaknya | Keterangan per baris)', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Paragraf Penutup', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d) {
        var html = buildMetaHeaderBlock(d);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">' + brText(d.pembuka) + '</p>';
        var lines = String(d.daftarItem || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
        if (lines.length) {
          html += '<table class="rpt"><thead><tr><th style="width:34px">No</th><th>Jenis yang Dikirim / Diajukan</th><th style="width:120px">Banyaknya</th><th>Keterangan</th></tr></thead><tbody>' +
            lines.map(function (ln, idx) {
              var p = ln.split('|');
              return '<tr><td>' + (idx + 1) + '</td><td>' + esc((p[0] || '').trim()) + '</td><td>' + esc((p[1] || '1 berkas').trim()) + '</td><td>' + esc((p[2] || '-').trim()) + '</td></tr>';
            }).join('') + '</tbody></table>';
        }
        html += '<p style="text-indent:28px;text-align:justify;margin:8px 0 0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'edaran',
      name: 'Surat Pemberitahuan / Edaran Sekolah',
      cat: 'Persuratan Umum',
      paper: 'A4',
      defaultClass: '400.3.5',
      defaultSifat: 'Penting',
      defaultPerihal: 'Pemberitahuan Kegiatan Akademik & Hari Efektif Belajar',
      signerMode: 'single_kepsek',
      defaults: function () {
        return {
          recipient: 'Bapak/Ibu Orang Tua/Wali & Warga Sekolah',
          recipientPlace: 'Tempat',
          lampiran: '-',
          isiUtama: 'Berdasarkan Kalender Pendidikan Tahun Pelajaran Berjalan, kami beritahukan kepada seluruh Orang Tua/Wali Peserta Didik bahwa kegiatan Asesmen / Pembelajaran Sekolah akan dilaksanakan sesuai jadwal terlampir.\n\nDimohon kerja sama orang tua untuk memantau kesiapan belajar, kehadiran tepat waktu, serta pelaksanaan 7 Kebiasaan Anak Indonesia Hebat selama di rumah.',
          penutup: 'Demikian pemberitahuan ini kami sampaikan. Atas perhatian dan dukungan Bapak/Ibu, kami ucapkan terima kasih.'
        };
      },
      fields: [
        { k: 'isiUtama', l: 'Isi Pemberitahuan / Edaran Lengkap', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Paragraf Penutup', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d) {
        var html = buildMetaHeaderBlock(d);
        html += '<p style="margin:0 0 8px">Dengan hormat,</p>';
        html += '<div style="text-indent:28px;text-align:justify;margin:0 0 10px">' + brText(d.isiUtama) + '</div>';
        html += '<p style="text-indent:28px;text-align:justify;margin:0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'panggilan_ortu',
      name: 'Surat Panggilan Orang Tua / Wali Siswa',
      cat: 'Kesiswaan & BK',
      paper: 'A4',
      defaultClass: '400.3.10',
      defaultSifat: 'Penting',
      defaultPerihal: 'Undangan Konsultasi / Pembinaan Peserta Didik',
      signerMode: 'dual_stempel',
      usesStudent: true,
      defaults: function () {
        return {
          recipient: 'Bapak/Ibu Orang Tua / Wali dari Siswa',
          recipientPlace: 'Tempat',
          lampiran: '-',
          targetName: '',
          targetClass: '-',
          hariTanggal: formatDayDateId(todayIso()),
          waktu: '09.00 WIB',
          tempat: 'Ruang Bimbingan Konseling (BK) Sekolah',
          menghadap: 'Wali Kelas & Guru BK',
          keperluan: 'Konsultasi pembinaan kehadiran, kedisiplinan, serta perkembangan capaian belajar peserta didik.',
          penutup: 'Kehadiran Bapak/Ibu tepat waktu sangat kami harapkan demi kebaikan bersama ananda. Atas perhatiannya diucapkan terima kasih.'
        };
      },
      fields: [
        { k: 'targetName', l: 'Nama Peserta Didik' },
        { k: 'targetClass', l: 'Kelas / Rombel' },
        { k: 'hariTanggal', l: 'Hari / Tanggal Hadir' },
        { k: 'waktu', l: 'Pukul' },
        { k: 'tempat', l: 'Tempat Menghadap' },
        { k: 'menghadap', l: 'Menghadap kepada' },
        { k: 'keperluan', l: 'Pokok Pembinaan / Agenda Konsultasi', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Penutup Surat', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d) {
        var html = buildMetaHeaderBlock(d);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">Dengan hormat,<br>Bersama ini kami mengundang kehadiran Bapak/Ibu Orang Tua/Wali dari peserta didik atas nama <strong>' + esc(d.targetName || '-') + '</strong> (Kelas <strong>' + esc(d.targetClass || '-') + '</strong>) untuk hadir ke sekolah pada:</p>';
        html += kvTable([
          ['Hari / Tanggal', d.hariTanggal || '-'],
          ['Waktu', d.waktu || '-'],
          ['Tempat', d.tempat || '-'],
          ['Menghadap', d.menghadap || '-'],
          ['Keperluan', brText(d.keperluan), true]
        ]);
        html += '<p style="text-indent:28px;text-align:justify;margin:8px 0 0">' + brText(d.penutup) + '</p>';
        return html;
      }
    },
    {
      id: 'berita_acara',
      name: 'Berita Acara Resmi Sekolah',
      cat: 'Berita Acara & Rapat',
      paper: 'F4',
      defaultClass: '400.3.5',
      defaultSifat: 'Biasa',
      defaultPerihal: 'Berita Acara Kegiatan / Serah Terima / Rapat Pleno',
      signerMode: 'berita_acara',
      defaults: function (ctx) {
        var sch = ctx.school || {};
        return {
          recipient: 'Arsip & Pihak Terkait',
          recipientPlace: sch.schoolName || 'Sekolah',
          lampiran: 'Daftar Hadir / Dokumentasi',
          judulBa: 'BERITA ACARA PENYELENGGARAAN KEGIATAN / RAPAT DINAS SEKOLAH',
          pihakPertama: (sch.principalName || 'Kepala Sekolah') + ' (Kepala Sekolah)',
          pihakKedua: (sch.teacherName || 'Ketua Pelaksana / TAS') + ' (Petugas / Panitia)',
          uraianBa: 'Telah dilaksanakan kegiatan / rapat koordinasi / pemeriksaan administrasi di ' + (sch.schoolName || 'Satuan Pendidikan') + ' dengan tertib, lancar, dan menghasilkan keputusan/kesepakatan bersama sebagaimana tercatat dalam lampiran berita acara ini.',
          catatanBa: 'Tidak terdapat kejadian luar biasa / catatan keberatan selama proses berlangsung.',
          penutup: 'Demikian Berita Acara ini dibuat dengan sesungguhnya dalam rangkap secukupnya untuk dipergunakan sebagaimana mestinya.'
        };
      },
      fields: [
        { k: 'judulBa', l: 'Judul Berita Acara (Kapital)', full: 1 },
        { k: 'pihakPertama', l: 'Pihak Kesatu / Pimpinan Rapat' },
        { k: 'pihakKedua', l: 'Pihak Kedua / Notulis / Panitia' },
        { k: 'uraianBa', l: 'Uraian Pelaksanaan & Keputusan', t: 'textarea', full: 1 },
        { k: 'catatanBa', l: 'Catatan Khusus / Keadaan', t: 'textarea', full: 1 },
        { k: 'penutup', l: 'Penutup', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d) {
        var html = buildTitledHeaderBlock(d.judulBa || 'BERITA ACARA', d.mailNumber);
        html += '<p style="text-indent:28px;text-align:justify;margin:0 0 8px">Pada hari ini, <strong>' + esc(formatDayDateId(d.dateIso)) + '</strong>, bertempat di lingkungan satuan pendidikan, kami yang bertanda tangan di bawah ini:</p>';
        html += kvTable([
          ['Pihak Kesatu', d.pihakPertama || '-'],
          ['Pihak Kedua', d.pihakKedua || '-']
        ]);
        html += '<p style="text-align:justify;margin:4px 0 8px"><strong>Uraian Kegiatan &amp; Hasil:</strong><br>' + brText(d.uraianBa) + '</p>';
        html += '<p style="text-align:justify;margin:4px 0 8px"><strong>Catatan Pelaksanaan:</strong><br>' + brText(d.catatanBa) + '</p>';
        html += '<p style="text-indent:28px;text-align:justify;margin:8px 0 0">' + brText(d.penutup) + '</p>';
        return html;
      }
    }
  ];

  var CUSTOM_TPL_KEY = 'simsekolah_custom_letter_templates_v1';

  var PLACEHOLDER_TOKENS = [
    '{NOMOR}', '{TANGGAL}', '{SEKOLAH}', '{NPSN}', '{TP}', '{SEMESTER}',
    '{KEPALA_SEKOLAH}', '{NIP_KEPALA}', '{PERIHAL}', '{PENERIMA}', '{TEMPAT}',
    '{NAMA_SISWA}', '{NIS}', '{KELAS}', '{NAMA_PEGAWAI}', '{NIP_PEGAWAI}'
  ];

  function loadCustomTemplates() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(CUSTOM_TPL_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(function (x) { return x && x.id && x.name; }) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCustomTemplates(list) {
    try {
      global.localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(Array.isArray(list) ? list : []));
      return true;
    } catch (e) {
      return false;
    }
  }

  function applyPlaceholders(text, d, ctx) {
    var sc = (ctx && ctx.school) || {};
    var map = {
      '{NOMOR}': d.mailNumber || '-',
      '{TANGGAL}': formatLongDateId(d.dateIso),
      '{SEKOLAH}': sc.schoolName || 'Satuan Pendidikan',
      '{NPSN}': sc.npsn || '-',
      '{TP}': sc.academicYear || '2026/2027',
      '{SEMESTER}': sc.semester || 'Ganjil',
      '{KEPALA_SEKOLAH}': sc.principalName || '-',
      '{NIP_KEPALA}': sc.principalNip || '-',
      '{PERIHAL}': d.subject || '-',
      '{PENERIMA}': d.recipient || '-',
      '{TEMPAT}': d.recipientPlace || 'Tempat',
      '{NAMA_SISWA}': d.targetName || '-',
      '{NIS}': d.targetNis || '-',
      '{KELAS}': d.targetClass || '-',
      '{NAMA_PEGAWAI}': d.assigneeName || '-',
      '{NIP_PEGAWAI}': d.assigneeNip || '-'
    };
    return String(text || '').replace(/\{[A-Z_]+\}/g, function (tok) {
      return Object.prototype.hasOwnProperty.call(map, tok) ? map[tok] : tok;
    });
  }

  function parseTableTextBlock(rawTableText) {
    var lines = String(rawTableText || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return '';
    var rows = lines.map(function (ln) {
      return ln.split('|').map(function (c) { return c.trim(); });
    });
    var html = '<table class="rpt"><thead><tr>' +
      rows[0].map(function (h) { return '<th>' + esc(h || '-') + '</th>'; }).join('') +
      '</tr></thead>';
    if (rows.length > 1) {
      html += '<tbody>' + rows.slice(1).map(function (r) {
        return '<tr>' + rows[0].map(function (_, ci) {
          return '<td>' + esc(r[ci] != null ? r[ci] : '') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>';
    }
    return html + '</table>';
  }

  function buildCustomTemplateObject(def) {
    def = def || {};
    return {
      id: def.id,
      isCustom: true,
      name: def.name || 'Template Kustom Sekolah',
      cat: def.cat || 'Kustom Sekolah',
      paper: String(def.paper || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4',
      defaultClass: def.defaultClass || '400.3.5',
      defaultSifat: def.defaultSifat || 'Biasa',
      defaultPerihal: def.defaultPerihal || def.name || 'Surat Resmi Sekolah',
      signerMode: def.signerMode || 'single_kepsek',
      headerMode: def.headerMode || 'meta',
      sourceName: def.sourceName || '',
      bodyText: def.bodyText || '',
      tableText: def.tableText || '',
      ccText: def.ccText || '',
      usesStudent: /\{NAMA_SISWA\}|\{NIS\}|\{KELAS\}/.test(String(def.bodyText || '') + ' ' + String(def.tableText || '')),
      usesStaff: /\{NAMA_PEGAWAI\}|\{NIP_PEGAWAI\}/.test(String(def.bodyText || '') + ' ' + String(def.tableText || '')),
      defaults: function () {
        return {
          titleText: def.defaultPerihal || def.name || 'SURAT RESMI SEKOLAH',
          headerMode: def.headerMode || 'meta',
          customBody: def.bodyText || '',
          customTableText: def.tableText || '',
          lampiran: '-',
          targetName: '',
          targetNis: '',
          targetClass: '-',
          assigneeName: '',
          assigneeNip: '-',
          assigneeRole: 'Guru / Tendik',
          ccText: def.ccText || ''
        };
      },
      fields: [
        { k: 'titleText', l: 'Judul Tengah / Tajuk Surat (dipakai pada mode Judul Tengah)', full: 1 },
        { k: 'customBody', l: 'Isi Template Surat (Editable — mendukung placeholder {NOMOR}, {TANGGAL}, {SEKOLAH}, {NAMA_SISWA}, dll.)', t: 'textarea', full: 1 },
        { k: 'customTableText', l: 'Tabel Lampiran / Data (Opsional — pisahkan kolom dengan |, baris 1 = Header)', t: 'textarea', full: 1 }
      ],
      buildHtml: function (d, ctx) {
        var hMode = d.headerMode || def.headerMode || 'meta';
        var html = '';
        if (hMode === 'titled') {
          html += buildTitledHeaderBlock(d.titleText || d.subject || def.name, d.mailNumber);
        } else if (hMode === 'meta') {
          html += buildMetaHeaderBlock(d);
        }
        var rawBody = applyPlaceholders(d.customBody != null ? d.customBody : def.bodyText, d, ctx);
        var paras = String(rawBody || '').split(/\n{2,}/);
        paras.forEach(function (p) {
          var tr = p.trim();
          if (!tr) return;
          if (/^#\s+/.test(tr)) {
            html += '<h4 style="margin:10px 0 4px;font-size:11pt;text-transform:uppercase">' + esc(tr.replace(/^#\s+/, '')) + '</h4>';
          } else {
            html += '<p style="text-align:justify;margin:0 0 8px">' + brText(tr) + '</p>';
          }
        });
        var rawTbl = applyPlaceholders(d.customTableText != null ? d.customTableText : def.tableText, d, ctx);
        if (String(rawTbl || '').trim()) {
          html += parseTableTextBlock(rawTbl);
        }
        return html;
      }
    };
  }

  var MAX_TEMPLATE_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
  var ALLOWED_TEMPLATE_EXTS = { docx: 1, doc: 1, pdf: 1, txt: 1 };
  var WATERMARK_OPTIONS = ['', 'ASLI', 'SALINAN', 'ARSIP SEKOLAH', 'DRAFT'];

  function extractTemplateFromFile(file) {
    if (!file) return Promise.reject(new Error('Pilih berkas .docx, .doc, atau .pdf terlebih dahulu.'));
    var fname = String(file.name || 'Template_Surat.docx');
    var ext = (fname.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_TEMPLATE_EXTS[ext]) {
      return Promise.reject(new Error('Format .' + (ext || '?') + ' ditolak demi keamanan. Hanya berkas .docx, .doc, .pdf, atau .txt yang diizinkan.'));
    }
    if (typeof file.size === 'number' && file.size > MAX_TEMPLATE_FILE_BYTES) {
      return Promise.reject(new Error('Ukuran berkas melebihi batas aman 8 MB (' + (file.size / (1024 * 1024)).toFixed(1) + ' MB). Kompres berkas terlebih dahulu.'));
    }
    if (typeof file.size === 'number' && file.size === 0) {
      return Promise.reject(new Error('Berkas kosong (0 byte). Pilih dokumen lain yang berisi teks surat.'));
    }
    var cleanTitle = fname.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Template Kustom Sekolah';

    function blocksToDraft(blocks, detectedTitle) {
      var bodyLines = [];
      var tableLines = [];
      (Array.isArray(blocks) ? blocks : []).forEach(function (b) {
        if (!b) return;
        if (b.type === 'table' && Array.isArray(b.rows)) {
          b.rows.forEach(function (row) {
            if (!Array.isArray(row)) return;
            var cells = row.map(function (c) {
              return String(c && typeof c === 'object' ? (c.t != null ? c.t : '') : (c != null ? c : '')).replace(/\r?\n/g, ' ').trim();
            });
            if (cells.some(Boolean)) tableLines.push(cells.join(' | '));
          });
          tableLines.push('');
        } else if (b.type === 'heading' && b.text) {
          bodyLines.push('# ' + String(b.text).trim());
        } else if (b.type === 'listItem' && b.text) {
          bodyLines.push('- ' + String(b.text).trim());
        } else if (b.text) {
          bodyLines.push(String(b.text).trim());
        }
      });
      var bodyText = bodyLines.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
      var tableText = tableLines.join('\n').trim();
      var isTitled = /surat keterangan|surat tugas|surat keputusan|berita acara|surat perintah|surat pernyataan/i.test(detectedTitle + ' ' + bodyText.slice(0, 240));
      return {
        name: cleanTitle,
        defaultPerihal: detectedTitle || cleanTitle,
        headerMode: isTitled ? 'titled' : 'meta',
        paper: 'A4',
        defaultClass: /tugas|spt/i.test(cleanTitle) ? '800' : (/undangan/i.test(cleanTitle) ? '005' : (/sppd|bos|keuangan/i.test(cleanTitle) ? '900' : '400.3.5')),
        defaultSifat: /segera|tugas|undangan/i.test(cleanTitle) ? 'Segera' : 'Biasa',
        signerMode: /berita acara/i.test(cleanTitle) ? 'berita_acara' : 'single_kepsek',
        bodyText: bodyText || 'Dengan hormat,\n\n(Silakan lengkapi isi template surat sesuai kebutuhan sekolah.)\n\nDemikian surat ini dibuat untuk dipergunakan sebagaimana mestinya.',
        tableText: tableText,
        sourceName: fname
      };
    }

    if (ext === 'txt') {
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () {
          resolve(blocksToDraft(String(fr.result || '').split(/\r?\n/).filter(Boolean).map(function (ln) { return { type: 'paragraph', text: ln }; }), cleanTitle));
        };
        fr.onerror = function () { reject(new Error('Gagal membaca file teks.')); };
        fr.readAsText(file, 'utf-8');
      });
    }

    return file.arrayBuffer().then(function (ab) {
      if (global.SimPerangkatImporter && typeof global.SimPerangkatImporter.parseArrayBuffer === 'function') {
        return global.SimPerangkatImporter.parseArrayBuffer(ab, fname).then(function (res) {
          if (res && res.ok && res.doc) {
            return blocksToDraft(res.doc.blocks || [], res.doc.judul || cleanTitle);
          }
          throw new Error((res && res.error) || 'Gagal mengekstrak isi berkas.');
        });
      }
      // Lightweight offline fallback for DOCX / PDF
      var loadNeed = ext === 'pdf' ? ['pdfjs'] : ['jszip'];
      var pLoad = (typeof global.SELoadLibs === 'function') ? global.SELoadLibs(loadNeed) : Promise.resolve();
      return pLoad.then(function () {
        if (ext === 'docx' && global.JSZip) {
          return global.JSZip.loadAsync(ab).then(function (zip) {
            var xmlFile = zip.file('word/document.xml');
            if (!xmlFile) throw new Error('File .docx tidak memiliki word/document.xml.');
            return xmlFile.async('string').then(function (xmlStr) {
              var parser = new DOMParser();
              var doc = parser.parseFromString(xmlStr, 'application/xml');
              var blocks = [];
              var body = doc.getElementsByTagName('w:body')[0] || doc.documentElement;
              Array.prototype.forEach.call(body.childNodes || [], function (node) {
                if (node.nodeName === 'w:p') {
                  var txt = Array.prototype.map.call(node.getElementsByTagName('w:t'), function (t) { return t.textContent || ''; }).join('').trim();
                  if (txt) blocks.push({ type: 'paragraph', text: txt });
                } else if (node.nodeName === 'w:tbl') {
                  var rows = [];
                  Array.prototype.forEach.call(node.getElementsByTagName('w:tr'), function (tr) {
                    var cells = [];
                    Array.prototype.forEach.call(tr.children || [], function (tc) {
                      if (tc.nodeName !== 'w:tc') return;
                      var cTxt = Array.prototype.map.call(tc.getElementsByTagName('w:t'), function (t) { return t.textContent || ''; }).join('').trim();
                      cells.push(cTxt);
                    });
                    if (cells.length) rows.push(cells);
                  });
                  if (rows.length) blocks.push({ type: 'table', rows: rows });
                }
              });
              return blocksToDraft(blocks, cleanTitle);
            });
          });
        }
        if (ext === 'pdf' && global.pdfjsLib) {
          return global.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise.then(function (pdf) {
            var pages = [];
            for (var p = 1; p <= Math.min(pdf.numPages, 12); p++) {
              pages.push(pdf.getPage(p).then(function (pg) {
                return pg.getTextContent().then(function (tc) {
                  return tc.items.map(function (it) { return it.str; }).join(' ');
                });
              }));
            }
            return Promise.all(pages).then(function (txts) {
              return blocksToDraft(txts.filter(Boolean).map(function (t) { return { type: 'paragraph', text: t }; }), cleanTitle);
            });
          });
        }
        throw new Error('Format belum didukung atau library pembaca (.docx/.pdf) belum termuat.');
      });
    });
  }

  function getAllTemplates(customList, snapshot) {
    var list = LETTER_TEMPLATES.slice();
    var customs = Array.isArray(customList) ? customList : loadCustomTemplates();
    customs.forEach(function (c) {
      if (c && c.id) list.push(buildCustomTemplateObject(c));
    });
    if (snapshot && snapshot.id && !list.some(function (x) { return x.id === snapshot.id; })) {
      list.push(buildCustomTemplateObject(snapshot));
    }
    return list;
  }

  function getTemplateById(id, customList, snapshot) {
    var all = getAllTemplates(customList, snapshot);
    return all.find(function (t) { return t.id === id; }) || LETTER_TEMPLATES[0];
  }

  function buildFullKopHtml(school, settings) {
    var sc = school || {};
    var cfg = Object.assign({}, DEFAULT_LETTER_SETTINGS, settings || {});
    var rawCity = String(sc.schoolCity || '').trim();
    var inst = String(cfg.instansiInduk || '').trim().toUpperCase();
    if (!inst && rawCity) {
      if (/^(pemerintah|pemkab|pemkot)\b/i.test(rawCity)) inst = rawCity.toUpperCase();
      else if (/^(kab\.?|kabupaten|kota)\b/i.test(rawCity)) inst = ('PEMERINTAH ' + rawCity).toUpperCase();
      else if (/\b(kab\.?|kabupaten)\b/i.test(String(sc.address || ''))) inst = ('PEMERINTAH KABUPATEN ' + rawCity).toUpperCase();
      else if (/\bkota\b/i.test(String(sc.address || ''))) inst = ('PEMERINTAH KOTA ' + rawCity).toUpperCase();
      else inst = ('PEMERINTAH ' + rawCity).toUpperCase();
    }
    var bid = String(cfg.bidangDinas || '').trim();
    var contactParts = [];
    if (sc.address) contactParts.push(sc.address);
    if (cfg.postalCode) contactParts.push('Kode Pos ' + cfg.postalCode);
    var contactLine2 = [];
    if (sc.npsn && sc.npsn !== '-') contactLine2.push('NPSN: ' + sc.npsn);
    if (cfg.phone) contactLine2.push('Telp. ' + cfg.phone);
    if (cfg.email) contactLine2.push('Pos-el: ' + cfg.email);
    if (cfg.website) contactLine2.push(cfg.website);

    var logoL = sc.logoKab || 'assets/logo-kab.png';
    var logoR = sc.logoSchool || 'assets/logo-sekolah.png';
    return '<table style="width:100%;border-collapse:collapse;border:0;margin-bottom:6px"><tr>' +
      '<td style="width:76px;border:0;padding:2px 0;vertical-align:middle;text-align:center">' +
      (logoL ? '<img src="' + esc(logoL) + '" alt="Logo Instansi" style="width:64px;height:64px;max-width:64px;max-height:64px;object-fit:contain;display:block;margin:0 auto">' : '') + '</td>' +
      '<td style="border:0;padding:0 8px;vertical-align:middle;text-align:center;line-height:1.25">' +
      (inst ? '<div style="font-size:11pt;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#1e293b">' + esc(inst) + '</div>' : '') +
      (bid ? '<div style="font-size:11.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#1e293b">' + esc(bid) + '</div>' : '') +
      '<div style="font-size:14.5pt;font-weight:800;text-transform:uppercase;color:#0f172a;margin-top:2px">' + esc((sc.schoolName || 'SATUAN PENDIDIKAN').toUpperCase()) + '</div>' +
      (contactParts.length ? '<div style="font-size:9pt;color:#334155;margin-top:2px">' + esc(contactParts.join(' • ')) + '</div>' : '') +
      (contactLine2.length ? '<div style="font-size:8.8pt;color:#334155">' + esc(contactLine2.join(' • ')) + '</div>' : '') +
      '</td>' +
      '<td style="width:76px;border:0;padding:2px 0;vertical-align:middle;text-align:center">' +
      (logoR ? '<img src="' + esc(logoR) + '" alt="Logo Sekolah" style="width:64px;height:64px;max-width:64px;max-height:64px;object-fit:contain;display:block;margin:0 auto">' : '') + '</td>' +
      '</tr></table>' +
      '<div style="border-top:3px solid #0f172a;border-bottom:1px solid #0f172a;height:3px;margin-bottom:14px"></div>';
  }

  function buildSignatureHtml(tpl, d, school) {
    var sc = school || {};
    var pName = sc.principalName || '................................';
    var pNip = sc.principalNip || '-';
    var tName = sc.teacherName || '................................';
    var tNip = sc.teacherNip || '-';
    var cityPref = d.cityPrefix ? (d.cityPrefix + ', ') : '';
    var dateOnlyTxt = formatLongDateId(d.dateIso);

    if (tpl.signerMode === 'berita_acara') {
      return '<table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed;margin-top:20px;font-size:10.5pt;page-break-inside:avoid">' +
        '<colgroup><col style="width:30mm"><col><col></colgroup>' +
        '<tr><td style="width:30mm;border:0;padding:0">&nbsp;</td>' +
        '<td style="border:0;padding:0 10px 0 0;vertical-align:top">Pihak Kesatu / Kepala Sekolah,<div style="height:56px"></div><strong><u>' + esc(pName) + '</u></strong><br>NIP. ' + esc(pNip) + '</td>' +
        '<td style="border:0;padding:0;vertical-align:top"><span class="sr-sig-date" data-city="' + esc(cityPref) + '">' + esc(cityPref + dateOnlyTxt) + '</span><br>Pihak Kedua / Petugas,<div style="height:56px"></div><strong><u>' + esc(d.pihakKedua || tName) + '</u></strong></td></tr></table>';
    }
    if (tpl.signerMode === 'dual_stempel') {
      return '<table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed;margin-top:20px;font-size:10.5pt;page-break-inside:avoid">' +
        '<colgroup><col style="width:30mm"><col><col></colgroup>' +
        '<tr><td style="width:30mm;border:0;padding:0">&nbsp;</td>' +
        '<td style="border:0;padding:0 10px 0 0;vertical-align:top">Mengetahui,<br>Kepala ' + esc(sc.schoolName || 'Sekolah') + '<div style="height:56px"></div><strong><u>' + esc(pName) + '</u></strong><br>NIP. ' + esc(pNip) + '</td>' +
        '<td style="border:0;padding:0;vertical-align:top"><span class="sr-sig-date" data-city="' + esc(cityPref) + '">' + esc(cityPref + dateOnlyTxt) + '</span><br>' + esc(d.menghadap || d.assigneeRole || 'Petugas / Wali Kelas') + '<div style="height:56px"></div><strong><u>' + esc(tName) + '</u></strong><br>NIP. ' + esc(tNip) + '</td></tr></table>';
    }
    // Standar Naskah Dinas tunggal Kepala Sekolah: sejajar kanan + ruang kiri longgar untuk stempel dinas sekolah
    return '<table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed;margin-top:22px;font-size:11pt;page-break-inside:avoid">' +
      '<colgroup><col style="width:52%"><col style="width:48%"></colgroup>' +
      '<tr><td style="border:0;padding:0;vertical-align:bottom">' +
      ccBlock(d.ccText) +
      '</td><td style="border:0;padding:0 0 0 12px;vertical-align:top">' +
      (tpl.id === 'sk_kepsek'
        ? ('<div>Ditetapkan di <span class="sr-sig-city">' + esc(d.cityPrefix || 'Sekolah') + '</span><br><span class="sr-sig-date" data-mode="ditetapkan" data-city="Pada tanggal ">Pada tanggal ' + esc(dateOnlyTxt) + '</span></div>')
        : ('<div class="sr-sig-date" data-city="' + esc(cityPref) + '">' + esc(cityPref + dateOnlyTxt) + '</div>')) +
      '<div style="margin-top:4px">Kepala ' + esc(sc.schoolName || 'Sekolah') + ',</div>' +
      '<div style="height:60px"></div>' +
      '<div><strong><u>' + esc(pName) + '</u></strong></div>' +
      '<div>NIP. ' + esc(pNip) + '</div>' +
      '</td></tr></table>';
  }

  function composeLetterDocumentHtml(tpl, d, ctx) {
    var kopHtml = buildFullKopHtml(ctx.school, ctx.settings);
    var bodyHtml = tpl.buildHtml(d, ctx);
    var sigHtml = buildSignatureHtml(tpl, d, ctx.school);
    var qrData = 'SIMSEKOLAH|SURAT:' + tpl.id + '|NO:' + (d.mailNumber || '-') + '|NPSN:' + ((ctx.school && ctx.school.npsn) || '-') + '|TGL:' + (d.dateIso || todayIso());
    var qrStrip = '<div style="display:flex;align-items:center;gap:10px;margin-top:16px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;page-break-inside:avoid">' +
      buildQrSvg(qrData, 54) +
      '<div style="font-size:8.3pt;color:#334155"><strong>Verifikasi Tata Naskah Dinas (QR)</strong><br>Kode: <code>' + esc(qrData) + '</code><br>Validasi keaslian dokumen resmi melalui halaman <em>cek.html</em>.</div></div>';
    var combined = kopHtml + bodyHtml + sigHtml + (tpl.signerMode !== 'single_kepsek' ? ccBlock(d.ccText) : '') + qrStrip;
    if (d.watermarkText) {
      var wmSafe = esc(String(d.watermarkText).toUpperCase().slice(0, 24));
      return '<div class="sr-wm-wrap" style="position:relative;overflow:hidden;">' +
        '<div style="pointer-events:none;user-select:none;position:absolute;top:42%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);font-size:48pt;font-weight:900;letter-spacing:0.14em;color:rgba(15,23,42,0.065);white-space:nowrap;z-index:0;">' + wmSafe + '</div>' +
        '<div style="position:relative;z-index:1;">' + combined + '</div></div>';
    }
    return combined;
  }

  function buildSrFooterHtml(titleText) {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    var timeTag = hh + '.' + mm + ' WIB';
    var ts = formatLongDateId(todayIso()) + ', ' + timeTag;
    var scName = (global.SimStore && global.SimStore.getState && global.SimStore.getState().school && global.SimStore.getState().school.schoolName) || '';
    var brand = scName ? ('SIM ' + scName + ' Pro') : 'SIM Sekolah Pro';
    return '<table class="sr-foot-tbl" style="width:100%;border:0;border-top:1px solid #cbd5e1;border-collapse:collapse;margin-top:18px;font-family:system-ui,sans-serif;font-size:8pt;color:#475569;page-break-inside:avoid;">' +
      '<tr><td style="border:0;padding:6px 6px 0 0;text-align:left;vertical-align:top;">' + esc(brand + ' • ' + (titleText || 'Naskah Dinas')) + '</td>' +
      '<td id="srFootDateText" data-time="' + esc(timeTag) + '" style="border:0;padding:6px 0 0 6px;text-align:right;vertical-align:top;white-space:nowrap;">Diunduh/Dicetak: ' + esc(ts) + '</td></tr></table>';
  }

  function cleanSrFilename(raw, fallback) {
    var s = String(raw || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length > 96) s = s.slice(0, 96).trim();
    return s || (fallback || 'Naskah Dinas');
  }

  function openStandalonePrintWindow(title, bodyHtml, opts) {
    opts = opts || {};
    var paper = String(opts.paper || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4';
    var land = Boolean(opts.landscape);
    var safeTitle = cleanSrFilename(title, 'Naskah Dinas');
    var srSavedPrefs = {};
    try {
      var rpSr = localStorage.getItem('sim_doc_sign_prefs_v1');
      if (rpSr) srSavedPrefs = JSON.parse(rpSr) || {};
    } catch (e) {}
    var srCityMatch = String(bodyHtml || '').match(/class="sr-sig-city">([^<]*)</i) || String(bodyHtml || '').match(/class="sr-sig-date"[^>]*data-city="([^"]*)"/i);
    var srInitCity = opts.cityPrefix !== undefined ? String(opts.cityPrefix).trim() : (srCityMatch ? srCityMatch[1].replace(/^Pada tanggal\s*$/i, '').replace(/,\s*$/, '').trim() : (srSavedPrefs.city !== undefined ? String(srSavedPrefs.city).trim() : ''));
    var srInitDateIso = opts.defaultDateIso || ((srSavedPrefs.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(srSavedPrefs.dateIso)) ? srSavedPrefs.dateIso : todayIso());
    if (!srInitCity && global.SimStore && global.SimStore.getState) {
      srInitCity = String((global.SimStore.getState().school && global.SimStore.getState().school.schoolCity) || '').trim();
    }
    var pageRule = paper === 'F4' ? (land ? '330mm 215mm' : '215mm 330mm') : ('A4 ' + (land ? 'landscape' : 'portrait'));
    var maxW = paper === 'F4' ? (land ? '330mm' : '215mm') : (land ? '297mm' : '210mm');
    var docHtml = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>' + esc(safeTitle) + '</title>' +
      '<style id="srPageStyle">@page{size:' + pageRule + ';margin:16mm 18mm}</style>' +
      '<style>*{box-sizing:border-box}body{margin:0;padding:14px;background:#eef2f6;color:#0f172a;font-family:"Times New Roman",Times,Georgia,serif;font-size:11pt;line-height:1.48}' +
      '.sr-wrap{max-width:' + maxW + ';margin:0 auto;background:#fff;padding:16mm 18mm;box-shadow:0 4px 18px rgba(15,23,42,.08);border-radius:6px}' +
      'table.rpt{width:100%;border-collapse:collapse;margin:8px 0;font-size:10pt}table.rpt th,table.rpt td{border:1px solid #475569;padding:5px 7px;text-align:left;word-break:break-word}table.rpt th{background:#f1f5f9;color:#0f172a;font-weight:700}' +
      '.no-print{position:sticky;top:0;z-index:25;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;padding:10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 4px 14px rgba(15,23,42,.1);font-family:system-ui,sans-serif}' +
      '@media print{body{padding:0;background:#fff}.no-print{display:none!important}.sr-wrap{max-width:none!important;width:100%!important;padding:0;box-shadow:none;border-radius:0}}' +
      '</style></head><body><div class="sr-wrap" id="srPaperWrap">' +
      '<div class="no-print"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px"><strong>Kertas:</strong>' +
      '<select id="srPaperSel" style="padding:5px 8px;border:1px solid #94a3b8;border-radius:6px">' +
      '<option value="A4-P"' + (paper === 'A4' && !land ? ' selected' : '') + '>A4 Portrait (210 x 297 mm)</option>' +
      '<option value="F4-P"' + (paper === 'F4' && !land ? ' selected' : '') + '>F4 / Folio Portrait (215 x 330 mm)</option>' +
      '<option value="A4-L"' + (paper === 'A4' && land ? ' selected' : '') + '>A4 Landscape</option>' +
      '<option value="F4-L"' + (paper === 'F4' && land ? ' selected' : '') + '>F4 Landscape</option>' +
      '</select>' +
      '<strong style="margin-left:4px;">Tempat:</strong>' +
      '<input id="srPrintCityInp" type="text" value="' + esc(srInitCity) + '" placeholder="Kota/Tempat" style="width:118px;padding:4px 8px;border:1px solid #94a3b8;border-radius:6px" />' +
      '<strong style="margin-left:2px;">Tanggal:</strong>' +
      '<input id="srPrintDateInp" type="date" value="' + esc(srInitDateIso) + '" style="padding:4px 8px;border:1px solid #94a3b8;border-radius:6px" />' +
      '<button type="button" id="srPrintTodayBtn" style="padding:4px 9px;background:#e2e8f0;color:#0f172a;border:1px solid #94a3b8;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer">Hari Ini</button></div>' +
      '<button onclick="window.print()" style="padding:8px 16px;background:#0d6e66;color:#fff;border:0;border-radius:6px;font-weight:700;cursor:pointer">Cetak / Simpan PDF</button></div>' +
      bodyHtml + buildSrFooterHtml(safeTitle) +
      '<script>document.getElementById("srPaperSel").onchange=function(){var v=this.value,m={"A4-P":["A4 portrait","210mm"],"F4-P":["215mm 330mm","215mm"],"A4-L":["A4 landscape","297mm"],"F4-L":["330mm 215mm","330mm"]}[v];if(!m)return;document.getElementById("srPageStyle").textContent="@page{size:"+m[0]+";margin:16mm 18mm}";document.getElementById("srPaperWrap").style.maxWidth=m[1];};' +
      'function __srUpdSig(){var ci=(document.getElementById("srPrintCityInp")||{}).value||"",city=ci.trim(),v=(document.getElementById("srPrintDateInp")||{}).value||"",m=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],d="";if(v){var p=v.split("-");d=parseInt(p[2],10)+" "+(m[parseInt(p[1],10)-1]||p[1])+" "+p[0];}try{localStorage.setItem("sim_doc_sign_prefs_v1",JSON.stringify({city:city,dateIso:v}));}catch(e){}document.querySelectorAll(".sr-sig-city").forEach(function(el){el.textContent=city||"Sekolah";});document.querySelectorAll(".sr-sig-date").forEach(function(el){if(el.getAttribute("data-mode")==="ditetapkan"){el.textContent="Pada tanggal "+(d||"....................");}else{var pref=city?(city+", "):"";el.setAttribute("data-city",pref);el.textContent=pref+(d||"....................");}});}document.getElementById("srPrintCityInp").oninput=__srUpdSig;document.getElementById("srPrintDateInp").onchange=__srUpdSig;document.getElementById("srPrintDateInp").oninput=__srUpdSig;document.getElementById("srPrintTodayBtn").onclick=function(){var d=new Date(),iso=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");document.getElementById("srPrintDateInp").value=iso;__srUpdSig();};</script>' +
      '</div></body></html>';

    var win = typeof global.open === 'function' ? global.open('', '_blank', 'width=960,height=780') : null;
    if (win && win.document) {
      win.document.open();
      win.document.write(docHtml);
      win.document.close();
      if (typeof win.focus === 'function') win.focus();
      return docHtml;
    }
    var pa = global.document && global.document.getElementById('print-area');
    if (pa) pa.innerHTML = bodyHtml + buildSrFooterHtml(safeTitle);
    return docHtml;
  }

  function exportWordHtmlFile(filename, title, fullHtml, paper) {
    var safeTitle = cleanSrFilename(title || filename, 'Naskah Dinas');
    var finalName = safeTitle + '.doc';
    var pageRule = paper === 'F4' ? '@page{size:21.5cm 33cm;margin:1.6cm 1.8cm}' : '@page{size:A4 portrait;margin:1.6cm 1.8cm}';
    var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(safeTitle) + '</title><style>' + pageRule +
      ' body{font-family:"Times New Roman",serif;font-size:11pt;color:#0f172a}table.rpt{border-collapse:collapse;width:100%}table.rpt th,table.rpt td{border:1px solid #475569;padding:5px}table.rpt th{background:#f1f5f9}</style>' +
      '</head><body>' + fullHtml + buildSrFooterHtml(safeTitle) + '</body></html>';
    if (global.SimStore && typeof global.SimStore.downloadBlob === 'function') {
      global.SimStore.downloadBlob(finalName, doc, 'application/msword');
      return doc;
    }
    try {
      var blob = new Blob([doc], { type: 'application/msword' });
      var a = global.document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = finalName;
      global.document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    } catch (e) {}
    return doc;
  }

  function buildDispositionPrintHtml(d, sc, cfg) {
    var instrs = Array.isArray(d.instructions) ? d.instructions : [];
    var kop = buildFullKopHtml(sc, cfg);
    return kop +
      '<div style="text-align:center;margin:4px 0 10px"><strong style="font-size:12pt;text-decoration:underline">LEMBAR DISPOSISI SURAT MASUK</strong></div>' +
      '<table class="rpt">' +
      '<tr><td style="width:24%"><strong>Surat dari</strong></td><td style="width:26%">' + esc(d.sender || '-') + '</td><td style="width:22%"><strong>Diterima Tanggal</strong></td><td style="width:28%">' + esc(formatLongDateId(d.receivedDate || todayIso())) + '</td></tr>' +
      '<tr><td><strong>No. Surat</strong></td><td>' + esc(d.mailNumber || '-') + '</td><td><strong>No. Agenda</strong></td><td><strong>' + esc(d.agendaNo || '-') + '</strong></td></tr>' +
      '<tr><td><strong>Tgl. Surat</strong></td><td>' + esc(d.letterDate ? formatLongDateId(d.letterDate) : '-') + '</td><td><strong>Sifat / Klasifikasi</strong></td><td>' + esc((d.urgency || 'Biasa') + ' / ' + (d.classCode || '-')) + '</td></tr>' +
      '<tr><td><strong>Perihal</strong></td><td colspan="3"><strong>' + esc(d.subject || '-') + '</strong></td></tr>' +
      '</table>' +
      '<table class="rpt" style="margin-top:8px"><thead><tr><th style="width:50%">Diteruskan Kepada Yth.:</th><th style="width:50%">Instruksi / Informasi Pimpinan:</th></tr></thead><tbody>' +
      '<tr><td style="vertical-align:top;min-height:110px"><strong>' + esc(d.target || '-') + '</strong><br><br><small>Status: ' + esc(d.status || 'Baru') + '</small></td>' +
      '<td style="vertical-align:top">' +
      DISP_INSTRUCTIONS.map(function (ins) {
        var checked = instrs.indexOf(ins) >= 0;
        return '<div style="margin:2px 0">' + (checked ? '&#9745;' : '&#9744;') + ' ' + esc(ins) + '</div>';
      }).join('') +
      '</td></tr>' +
      '<tr><td colspan="2" style="min-height:70px;vertical-align:top"><strong>Catatan Kepala Sekolah:</strong><br>' + brText(d.note || '-') + '</td></tr>' +
      '</tbody></table>' +
      '<table style="width:100%;border:0;margin-top:16px;font-size:10.5pt"><tr><td style="width:55%;border:0"></td><td style="border:0">Mengetahui,<br>Kepala ' + esc(sc.schoolName || 'Sekolah') + '<div style="height:52px"></div><strong><u>' + esc(sc.principalName || '-') + '</u></strong><br>NIP. ' + esc(sc.principalNip || '-') + '</td></tr></table>';
  }

  function createSimAdapter(store) {
    return {
      mode: 'sim',
      canWrite: function () { return typeof store.canRole === 'function' ? store.canRole('manageTuOps') : true; },
      canDispose: function () {
        var r = typeof store.getActiveRole === 'function' ? store.getActiveRole() : 'GURU';
        return r === 'KEPALA_SEKOLAH' || (typeof store.canRole === 'function' ? store.canRole('manageTuOps') : true);
      },
      getSchool: function () {
        var st = store.getState(), sc = st.school || {};
        var kab = '', schLogo = '';
        try { kab = localStorage.getItem(store.SCHOOL_KAB_LOGO_KEY) || ''; } catch (e) {}
        try { schLogo = localStorage.getItem(store.SCHOOL_LOGO_KEY) || ''; } catch (e) {}
        return {
          schoolName: sc.schoolName || 'Satuan Pendidikan',
          npsn: sc.npsn || '-',
          address: sc.address || '',
          city: sc.schoolCity || '',
          principalName: sc.principalName || '-',
          principalNip: sc.principalNip || '-',
          teacherName: sc.teacherName || '-',
          teacherNip: sc.teacherNip || '-',
          academicYear: sc.academicYear || '2026/2027',
          semester: sc.semester || 'Ganjil',
          logoKab: /^data:image\//i.test(kab) ? kab : 'assets/logo-kab.png',
          logoSchool: /^data:image\//i.test(schLogo) ? schLogo : 'assets/logo-sekolah.png'
        };
      },
      getSettings: function () {
        return Object.assign({}, DEFAULT_LETTER_SETTINGS, (store.getState().letterSettings || {}));
      },
      saveSettings: function (patch) {
        store.mutate(function (s) {
          s.letterSettings = Object.assign({}, DEFAULT_LETTER_SETTINGS, s.letterSettings || {}, patch || {});
        }, 'Simpan Pengaturan Kop & Pola Nomor Surat');
        return Promise.resolve(this.getSettings());
      },
      getStudents: function () { return store.getState().students || []; },
      getStaff: function () { return store.getState().staff || []; },
      getSeq: function () {
        var st = store.getState();
        return nextLetterSeq(st.outgoingLetters || [], st.outgoingMailSeq || 1);
      },
      bumpSeq: function (val) {
        store.mutate(function (s) { s.outgoingMailSeq = Math.max(1, Number(val) || ((s.outgoingMailSeq || 1) + 1)); }, 'Naikkan Nomor Urut Surat');
        return Promise.resolve(this.getSeq());
      },
      loadAll: function () {
        var st = store.getState();
        return Promise.resolve({
          letters: st.outgoingLetters || [],
          dispositions: st.dispositions || [],
          settings: this.getSettings(),
          seq: this.getSeq()
        });
      },
      saveLetter: function (rec) {
        store.mutate(function (s) {
          if (!Array.isArray(s.outgoingLetters)) s.outgoingLetters = [];
          var exists = s.outgoingLetters.some(function (x) { return x.id === rec.id; });
          if (exists) s.outgoingLetters = s.outgoingLetters.map(function (x) { return x.id === rec.id ? rec : x; });
          else s.outgoingLetters.unshift(rec);
          var sq = Number(rec.seq) || 0;
          if (sq >= (s.outgoingMailSeq || 1)) s.outgoingMailSeq = sq + 1;
        }, 'Simpan Surat Keluar', rec.mailNumber + ' — ' + rec.subject);
        return Promise.resolve(rec);
      },
      deleteLetter: function (id) {
        store.mutate(function (s) {
          s.outgoingLetters = (s.outgoingLetters || []).filter(function (x) { return x.id !== id; });
        }, 'Hapus Surat Keluar', id);
        return Promise.resolve(true);
      },
      saveDisposition: function (rec) {
        store.mutate(function (s) {
          var exists = s.dispositions.some(function (x) { return x.id === rec.id; });
          if (exists) s.dispositions = s.dispositions.map(function (x) { return x.id === rec.id ? rec : x; });
          else s.dispositions.unshift(rec);
        }, 'Simpan E-Disposisi Surat Masuk', rec.agendaNo + ' — ' + rec.subject);
        return Promise.resolve(rec);
      },
      deleteDisposition: function (id) {
        store.mutate(function (s) {
          s.dispositions = s.dispositions.filter(function (x) { return x.id !== id; });
        }, 'Hapus E-Disposisi', id);
        return Promise.resolve(true);
      },
      toast: function (t, m) {
        if (global.SimUI && global.SimUI.toast) global.SimUI.toast(t, m, 'SURAT');
      },
      confirm: function (t, m, cb) {
        if (global.SimUI && global.SimUI.confirm) global.SimUI.confirm(t, m, cb, 'Hapus');
        else if (typeof confirm !== 'function' || confirm(m || t)) cb();
      },
      exportCsv: function (fname, headers, rows) { store.exportCsv(fname, headers, rows); },
      printDoc: function (title, bodyHtml, opts) { return openStandalonePrintWindow(title, bodyHtml, opts); }
    };
  }

  function createCloudAdapter(opts) {
    var api = global.SEApi;
    var SE = global.SmartEduModule;
    var ui = global.SEUi;
    var boot = (SE && SE.state && SE.state.boot) || {};
    var role = boot.role || 'GURU';
    var token = SE && SE.state ? SE.state.token : null;
    var hasServer = Boolean(api && api.hasServer && api.hasServer() && token);
    var lsKey = 'se26_surat_local_cache_v1';

    function readLocal() {
      try { return JSON.parse(localStorage.getItem(lsKey) || '{}') || {}; } catch (e) { return {}; }
    }
    function writeLocal(data) {
      try { localStorage.setItem(lsKey, JSON.stringify(data || {})); } catch (e) {}
    }

    return {
      mode: 'cloud',
      canWrite: function () { return (role === 'ADMIN' || role === 'TAS') && !(SE && SE.isArchiveView && SE.isArchiveView()); },
      canDispose: function () { return (role === 'ADMIN' || role === 'TAS' || role === 'KEPSEK') && !(SE && SE.isArchiveView && SE.isArchiveView()); },
      getSchool: function () {
        var sch = boot.school || {};
        return {
          schoolName: sch.school_name || 'Satuan Pendidikan',
          npsn: sch.npsn || '-',
          address: sch.address || '',
          city: sch.city || '',
          principalName: sch.headmaster_name || '-',
          principalNip: sch.headmaster_nip || '-',
          teacherName: boot.name || '-',
          teacherNip: boot.nip || '-',
          academicYear: sch.academic_year || '2026/2027',
          semester: sch.semester || 'Ganjil',
          logoKab: 'assets/logo-kab.png',
          logoSchool: 'assets/logo-sekolah.png'
        };
      },
      getSettings: function () {
        var loc = readLocal();
        return Object.assign({}, DEFAULT_LETTER_SETTINGS, loc.settings || {});
      },
      saveSettings: function (patch) {
        var loc = readLocal();
        loc.settings = Object.assign({}, DEFAULT_LETTER_SETTINGS, loc.settings || {}, patch || {});
        writeLocal(loc);
        if (hasServer && this.canWrite()) {
          return api.call(token, 'mailConfigSave', { settings: loc.settings }).catch(function () {}).then(function () { return loc.settings; });
        }
        return Promise.resolve(loc.settings);
      },
      getStudents: function () { return []; },
      getStaff: function () { return boot.teachers || []; },
      getSeq: function () {
        var loc = readLocal();
        return nextLetterSeq(loc.letters || [], loc.seq || 1);
      },
      bumpSeq: function (val) {
        var loc = readLocal();
        loc.seq = Math.max(1, Number(val) || ((loc.seq || 1) + 1));
        writeLocal(loc);
        return Promise.resolve(loc.seq);
      },
      loadAll: function () {
        var loc = readLocal();
        if (!hasServer) {
          return Promise.resolve({
            letters: loc.letters || [],
            dispositions: loc.dispositions || [],
            settings: this.getSettings(),
            seq: nextLetterSeq(loc.letters || [], loc.seq || 1)
          });
        }
        return Promise.all([
          api.call(token, 'mailList', {}).catch(function () { return { rows: loc.letters || [], seq: loc.seq || 1, settings: loc.settings }; }),
          api.call(token, 'dispList', {}).catch(function () { return { rows: loc.dispositions || [] }; }),
          api.call(token, 'crudList', { table: 'students' }).catch(function () { return { rows: [] }; })
        ]).then(function (res) {
          var m = res[0] || {}, d = res[1] || {}, stuRes = res[2] || {};
          loc.letters = Array.isArray(m.rows) ? m.rows : (loc.letters || []);
          loc.dispositions = Array.isArray(d.rows) ? d.rows : (loc.dispositions || []);
          if (m.settings && typeof m.settings === 'object') loc.settings = Object.assign({}, DEFAULT_LETTER_SETTINGS, m.settings);
          loc.seq = nextLetterSeq(loc.letters, m.seq || loc.seq || 1);
          loc._students = Array.isArray(stuRes.rows) ? stuRes.rows : [];
          writeLocal(loc);
          return { letters: loc.letters, dispositions: loc.dispositions, settings: loc.settings || DEFAULT_LETTER_SETTINGS, seq: loc.seq, students: loc._students };
        });
      },
      saveLetter: function (rec) {
        var loc = readLocal();
        var list = loc.letters || [];
        var hit = list.some(function (x) { return x.id === rec.id; });
        loc.letters = hit ? list.map(function (x) { return x.id === rec.id ? rec : x; }) : [rec].concat(list);
        loc.seq = Math.max(Number(loc.seq) || 1, (Number(rec.seq) || 0) + 1);
        writeLocal(loc);
        if (!hasServer) return Promise.resolve(rec);
        return api.call(token, 'mailSave', { item: rec }).then(function (r) { return (r && r.item) || rec; });
      },
      deleteLetter: function (id) {
        var loc = readLocal();
        loc.letters = (loc.letters || []).filter(function (x) { return x.id !== id; });
        writeLocal(loc);
        if (!hasServer) return Promise.resolve(true);
        return api.call(token, 'mailDelete', { id: id });
      },
      saveDisposition: function (rec) {
        var loc = readLocal();
        var list = loc.dispositions || [];
        var hit = list.some(function (x) { return x.id === rec.id; });
        loc.dispositions = hit ? list.map(function (x) { return x.id === rec.id ? rec : x; }) : [rec].concat(list);
        writeLocal(loc);
        if (!hasServer) return Promise.resolve(rec);
        return api.call(token, 'dispSave', { item: rec }).then(function (r) { return (r && r.item) || rec; });
      },
      deleteDisposition: function (id) {
        var loc = readLocal();
        loc.dispositions = (loc.dispositions || []).filter(function (x) { return x.id !== id; });
        writeLocal(loc);
        if (!hasServer) return Promise.resolve(true);
        return api.call(token, 'dispDelete', { id: id });
      },
      toast: function (t, m) {
        if (ui && ui.toast) ui.toast((t ? t + ': ' : '') + (m || ''), /gagal|error/i.test(t || '') ? 'err' : 'ok');
      },
      confirm: function (t, m, cb) {
        if (ui && ui.modal) {
          ui.modal({ title: t || 'Konfirmasi', body: '<p>' + esc(m || '') + '</p>', okLabel: 'Ya, Lanjutkan', onOk: cb });
        } else if (typeof confirm !== 'function' || confirm(m || t)) cb();
      },
      exportCsv: function (fname, headers, rows) {
        var csv = [headers.join(',')].concat(rows.map(function (r) {
          return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
        })).join('\r\n');
        var b = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        var a = global.document.createElement('a');
        a.href = URL.createObjectURL(b); a.download = fname;
        global.document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      },
      printDoc: function (title, bodyHtml, opts) {
        if (SE && typeof SE.printHtml === 'function') {
          SE.printHtml(bodyHtml, Boolean(opts && opts.landscape), title || 'Naskah-Dinas', opts);
          return bodyHtml;
        }
        return openStandalonePrintWindow(title, bodyHtml, opts);
      }
    };
  }

  function mount(hostEl, options) {
    if (!hostEl) return;
    options = options || {};
    var adapter = options.mode === 'cloud' || (!options.store && global.SmartEduModule && !global.SimStore)
      ? createCloudAdapter(options)
      : createSimAdapter(options.store || global.SimStore);

    var hc = options.hostCtx || {};
    var prefill = options.prefill || null;
    if (prefill && hc) {
      hc._srSubTab = prefill.subTab || 'buat';
      hc._srCustomNo = !!prefill.mailNumber;
      hc._srEditLetterId = null;
      hc._srDraft = null;
    }
    var state = {
      subTab: (prefill && prefill.subTab) || options.subTab || hc._srSubTab || 'buat',
      letters: [],
      dispositions: [],
      customTemplates: loadCustomTemplates(),
      importOpen: false,
      importDraft: null,
      importBusy: false,
      students: adapter.getStudents() || [],
      staff: adapter.getStaff() || [],
      settings: adapter.getSettings(),
      seq: adapter.getSeq(),
      editLetterId: hc._srEditLetterId || null,
      editDispId: hc._srEditDispId || null,
      searchQ: hc._srSearchQ || '',
      customNumberEdited: Boolean(hc._srCustomNo),
      draft: null
    };

    function resolveTpl(id, snap) {
      return getTemplateById(id, state.customTemplates, snap);
    }

    function createEmptyDraft(tplId, presetData) {
      var tpl = resolveTpl(tplId || 'undangan', presetData && presetData.customTplSnapshot);
      var sc = adapter.getSchool();
      var cfg = state.settings;
      var clsCode = (presetData && presetData.classCode) || cfg.defaultClassCode || tpl.defaultClass || '400.3.5';
      var schCode = (presetData && presetData.schoolMailCode) || defaultSchoolCode(sc);
      var dIso = (presetData && presetData.dateIso) || todayIso();
      var seq = (presetData && presetData.seq) || nextLetterSeq(state.letters, state.seq);
      var num = (presetData && presetData.mailNumber) || buildLetterNumber({
        seq: seq, classCode: clsCode, schoolMailCode: schCode, dateIso: dIso, pattern: cfg.numberPattern
      });
      var base = {
        id: (presetData && presetData.id) || ('ltr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)),
        tplId: tpl.id,
        seq: seq,
        classCode: clsCode,
        schoolMailCode: schCode,
        mailNumber: num,
        sifat: (presetData && presetData.sifat) || tpl.defaultSifat || 'Biasa',
        lampiran: (presetData && presetData.lampiran) || '-',
        dateIso: dIso,
        cityPrefix: sc.city || '',
        subject: (presetData && presetData.subject) || tpl.defaultPerihal,
        recipient: (presetData && presetData.recipient) || 'Bapak/Ibu / Pihak Terkait',
        recipientPlace: (presetData && presetData.recipientPlace) || 'Tempat',
        ccText: (presetData && presetData.ccText) || ''
      };
      var tplDefs = typeof tpl.defaults === 'function' ? tpl.defaults({ school: sc, settings: cfg }) : {};
      return Object.assign({}, base, tplDefs, presetData || {});
    }

    state.draft = (!prefill && hc._srDraft && hc._srDraft.tplId)
      ? hc._srDraft
      : createEmptyDraft(prefill && prefill.tplId ? prefill.tplId : 'undangan', prefill || null);
    if (prefill && prefill.mailNumber) state.customNumberEdited = true;

    function syncHostCtx() {
      if (!options.hostCtx) return;
      hc._srSubTab = state.subTab;
      hc._srDraft = state.draft;
      hc._srCustomNo = state.customNumberEdited;
      hc._srEditLetterId = state.editLetterId;
      hc._srEditDispId = state.editDispId;
      hc._srSearchQ = state.searchQ;
    }

    function buildCtx() {
      return { school: adapter.getSchool(), settings: state.settings };
    }

    function updatePreviewOnly() {
      syncHostCtx();
      var pv = hostEl.querySelector('#srLivePreview');
      if (!pv) return;
      var tpl = resolveTpl(state.draft.tplId, state.draft.customTplSnapshot);
      pv.innerHTML = composeLetterDocumentHtml(tpl, state.draft, buildCtx());
    }

    function render() {
      syncHostCtx();
      var canW = adapter.canWrite();
      var canD = adapter.canDispose();
      var tpl = resolveTpl(state.draft.tplId, state.draft.customTplSnapshot);
      var sc = adapter.getSchool();
      var cfg = state.settings;
      var d = state.draft;
      var presetHit = CLASSIFICATION_PRESETS.some(function (p) { return p.code === d.classCode && p.code !== 'CUSTOM'; });
      var customCount = state.customTemplates.length;
      var tab1Label = customCount > 0 ? ('1. Buat Surat Resmi (10 + ' + customCount + ' Template)') : '1. Buat Surat Resmi (10 Template)';

      var html = '<div id="srSuiteRoot">' +
        '<div class="ws-subtabs" style="margin-bottom:12px;">' +
        '<button type="button" class="ws-subtab ' + (state.subTab === 'buat' ? 'is-active' : '') + '" data-sr-tab="buat">' + esc(tab1Label) + '</button>' +
        '<button type="button" class="ws-subtab ' + (state.subTab === 'agenda_keluar' ? 'is-active' : '') + '" data-sr-tab="agenda_keluar">2. Buku Agenda Surat Keluar (' + state.letters.length + ')</button>' +
        '<button type="button" class="ws-subtab ' + (state.subTab === 'disposisi' ? 'is-active' : '') + '" data-sr-tab="disposisi">3. Surat Masuk &amp; E-Disposisi (' + state.dispositions.length + ')</button>' +
        '<button type="button" class="ws-subtab ' + (state.subTab === 'pengaturan' ? 'is-active' : '') + '" data-sr-tab="pengaturan">4. Pengaturan Kop &amp; Pola Nomor</button>' +
        '</div>';

      if (state.subTab === 'pengaturan') {
        html += '<form id="srCfgForm" class="panel-card">' +
          '<h4>Identitas Kop Resmi Nasional &amp; Kebijakan Penomoran Sekolah</h4>' +
          '<p style="font-size:0.8rem;color:var(--text-muted);margin:4px 0 10px;">Atur baris instansi/dinas, kode klasifikasi default, kode unit sekolah, serta pola nomor surat sesuai Perbup atau kebijakan sekolah.</p>' +
          '<div class="grid-2">' +
          '<div class="field-group"><label class="field-label">Instansi Induk (Baris Kop 1, opsional)</label><input id="srCfgInstansi" class="input" value="' + esc(cfg.instansiInduk) + '" placeholder="PEMERINTAH KABUPATEN MOJOKERTO" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Dinas / Yayasan Pengampu (Baris Kop 2)</label><input id="srCfgDinas" class="input" value="' + esc(cfg.bidangDinas) + '" placeholder="DINAS PENDIDIKAN" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Kode Klasifikasi Default</label><input id="srCfgKlas" class="input" value="' + esc(cfg.defaultClassCode) + '" placeholder="400.3.5 atau 421.3" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Kode Sekolah / Satker di Nomor Surat</label><input id="srCfgKode" class="input" value="' + esc(cfg.schoolMailCode) + '" placeholder="' + esc(defaultSchoolCode(sc)) + '" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Pola Penomoran Surat (Token: {SEQ}, {KLAS}, {KODE}, {BLN}, {MM}, {THN})</label><input id="srCfgPattern" class="input" value="' + esc(cfg.numberPattern) + '" placeholder="{SEQ}/{KLAS}/{KODE}/{BLN}/{THN}" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Kode Pos</label><input id="srCfgPos" class="input" value="' + esc(cfg.postalCode) + '" placeholder="61372" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Telepon Sekolah</label><input id="srCfgPhone" class="input" value="' + esc(cfg.phone) + '" placeholder="(0321) ..." ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Pos-el / Email Sekolah</label><input id="srCfgEmail" class="input" value="' + esc(cfg.email) + '" placeholder="admin@sekolah.sch.id" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group full"><label class="field-label">Laman / Website Sekolah</label><input id="srCfgWeb" class="input" value="' + esc(cfg.website) + '" placeholder="https://..." ' + (canW ? '' : 'disabled') + ' /></div>' +
          '</div>' +
          (canW ? '<button type="submit" class="btn-primary btn-sm" style="margin-top:8px;">Simpan Kebijakan Kop &amp; Penomoran</button>' : '') +
          '</form>';
      } else if (state.subTab === 'agenda_keluar') {
        var qL = state.searchQ.trim().toLowerCase();
        var filteredL = state.letters.filter(function (x) {
          return !qL || [x.mailNumber, x.subject, x.recipient, x.tplId, x.classCode].join(' ').toLowerCase().indexOf(qL) >= 0;
        });
        html += '<div class="sub-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<input id="srSearchInp" class="input" style="max-width:280px;" value="' + esc(state.searchQ) + '" placeholder="Cari nomor surat, perihal, atau tujuan..." />' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" class="btn-outline btn-sm" id="btnSrPrintAgendaOut">Cetak Buku Agenda Keluar PDF</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnSrCsvOut">Ekspor CSV Surat Keluar</button>' +
          '</div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>No. Surat &amp; Klasifikasi</th><th>Tanggal &amp; Jenis</th><th>Perihal &amp; Tujuan</th><th>Aksi</th></tr></thead><tbody>' +
          (filteredL.length ? filteredL.map(function (it) {
            var tplInfo = resolveTpl(it.tplId || it.templateId, it.customTplSnapshot);
            return '<tr><td><strong>' + esc(it.mailNumber) + '</strong><br><small>Klas: ' + esc(it.classCode || '-') + ' • Sifat: ' + esc(it.sifat || 'Biasa') + '</small></td>' +
              '<td>' + esc(formatLongDateId(it.dateIso)) + '<br><small>' + esc(tplInfo.name) + '</small></td>' +
              '<td><strong>' + esc(it.subject) + '</strong><br><small>Kepada: ' + esc(it.recipient || '-') + '</small></td>' +
              '<td><div class="action-row">' +
              '<button type="button" class="btn-outline btn-sm" data-sr-reprint="' + esc(it.id) + '">Cetak PDF</button>' +
              '<button type="button" class="btn-outline btn-sm" data-sr-reword="' + esc(it.id) + '">Word .doc</button>' +
              (canW ? '<button type="button" class="btn-outline btn-sm" data-sr-edit="' + esc(it.id) + '">Edit</button>' : '') +
              (canW ? '<button type="button" class="btn-danger btn-sm" data-sr-del="' + esc(it.id) + '">Hapus</button>' : '') +
              '</div></td></tr>';
          }).join('') : '<tr><td colspan="4" style="text-align:center;padding:16px;color:var(--text-muted);">Belum ada surat keluar tersimpan. Buat &amp; cetak surat di tab 1 agar otomatis tercatat.</td></tr>') +
          '</tbody></table></div>';
      } else if (state.subTab === 'disposisi') {
        var editD = state.editDispId ? state.dispositions.find(function (x) { return x.id === state.editDispId; }) : null;
        if (state.editDispId && !editD) state.editDispId = null;
        var defAgenda = editD ? (editD.agendaNo || nextAgendaNo(state.dispositions, todayIso())) : nextAgendaNo(state.dispositions, todayIso());
        var curInstrs = editD && Array.isArray(editD.instructions) ? editD.instructions : [];
        html += '<div class="grid-2" style="margin-bottom:14px;">' +
          '<form id="dispForm" class="panel-card ' + (editD ? 'edit-form-active' : '') + '">' +
          (editD ? '<div class="edit-banner"><span>Mengedit Disposisi: ' + esc(editD.mailNumber) + '</span><button type="button" class="btn-outline btn-sm" id="btnCancelEditDisp">Batal</button></div>' : '') +
          '<h4>' + (editD ? 'Edit Surat Masuk &amp; Lembar Disposisi' : 'Input Surat Masuk &amp; E-Disposisi Nasional') + '</h4>' +
          '<div class="grid-2">' +
          '<div class="field-group"><label class="field-label">No. Agenda Surat Masuk (Bisa Ubah)</label><input id="dAgendaNo" class="input" value="' + esc(defAgenda) + '" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Kode Klasifikasi &amp; Sifat</label><div style="display:flex;gap:6px;"><input id="dClassCode" class="input" style="width:95px;" value="' + esc(editD ? (editD.classCode || cfg.defaultClassCode) : cfg.defaultClassCode) + '" placeholder="400.3.5" ' + (canW ? '' : 'disabled') + ' /><select id="dUrgency" class="select" ' + (canW ? '' : 'disabled') + '>' +
          SIFAT_LIST.map(function (sf) { return '<option ' + ((editD ? editD.urgency : 'Biasa') === sf ? 'selected' : '') + '>' + esc(sf) + '</option>'; }).join('') +
          '</select></div></div>' +
          '<div class="field-group"><label class="field-label">No. Surat Masuk Asli</label><input id="dMailNo" class="input" value="' + esc(editD ? editD.mailNumber : '') + '" placeholder="Mis: 400.3/112/DISDIK/2026" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Pengirim / Instansi</label><input id="dSender" class="input" value="' + esc(editD ? editD.sender : '') + '" placeholder="Dinas Pendidikan / Instansi" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Tanggal Surat</label><input id="dLetterDate" type="date" class="input" value="' + esc(editD ? (editD.letterDate || todayIso()) : todayIso()) + '" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Tanggal Diterima</label><input id="dRecvDate" type="date" class="input" value="' + esc(editD ? (editD.receivedDate || todayIso()) : todayIso()) + '" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '</div>' +
          '<div class="field-group"><label class="field-label">Perihal Surat</label><input id="dSubj" class="input" required value="' + esc(editD ? editD.subject : '') + '" placeholder="Ringkasan perihal surat masuk" ' + (canW ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Diteruskan Kepada Yth.</label><input id="dTarget" class="input" value="' + esc(editD ? editD.target : 'Waka Kurikulum / Kepala Sekolah') + '" placeholder="Waka Kurikulum / Bendahara BOS / Guru BK" ' + (canD ? '' : 'disabled') + ' /></div>' +
          '<div class="field-group"><label class="field-label">Instruksi Kepala Sekolah / Pimpinan</label><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:4px;font-size:0.78rem;">' +
          DISP_INSTRUCTIONS.map(function (ins, i) {
            var chk = curInstrs.indexOf(ins) >= 0;
            return '<label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="dInstr" value="' + esc(ins) + '" ' + (chk ? 'checked' : '') + ' ' + (canD ? '' : 'disabled') + ' /> ' + esc(ins) + '</label>';
          }).join('') + '</div></div>' +
          '<div class="field-group"><label class="field-label">Catatan Disposisi Pimpinan</label><textarea id="dNote" class="textarea" rows="2" placeholder="Catatan arahan tindak lanjut..." ' + (canD ? '' : 'disabled') + '>' + esc(editD ? (editD.note || '') : '') + '</textarea></div>' +
          (canD ? '<button type="submit" class="btn-primary btn-sm">' + (editD ? 'Simpan Perubahan Disposisi' : 'Simpan Disposisi Resmi') + '</button>' : '') +
          '</form>' +
          '<div class="panel-card"><h4>Buku Agenda Surat Masuk &amp; Cetak Lembar Disposisi</h4>' +
          '<p style="font-size:0.8rem;color:var(--text-muted);margin:6px 0 10px;">Cetak Lembar Disposisi resmi untuk dilampirkan pada surat fisik atau ekspor Agenda Surat Masuk.</p>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
          '<button type="button" class="btn-outline btn-sm" id="btnSrPrintAgendaIn">Cetak Agenda Masuk PDF</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnSrCsvIn">Ekspor CSV Surat Masuk</button>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Agenda &amp; No. Surat</th><th>Perihal &amp; Pengirim</th><th>Tujuan &amp; Status</th><th>Aksi</th></tr></thead><tbody>' +
          (state.dispositions.length ? state.dispositions.map(function (dd) {
            return '<tr><td><strong>' + esc(dd.agendaNo || '-') + '</strong><br><small>' + esc(dd.mailNumber || '-') + ' (' + esc(dd.urgency || 'Biasa') + ')</small></td>' +
              '<td><strong>' + esc(dd.subject) + '</strong><br><small>' + esc(dd.sender || '-') + '</small></td>' +
              '<td>' + esc(dd.target || '-') + '<br><span class="badge">' + esc(dd.status || 'Baru') + '</span></td>' +
              '<td><div class="action-row">' +
              '<button type="button" class="btn-outline btn-sm" data-print-disp="' + esc(dd.id) + '">Lembar PDF</button>' +
              (canD ? '<button type="button" class="btn-outline btn-sm" data-adv-disp="' + esc(dd.id) + '">Status</button>' : '') +
              (canD ? '<button type="button" class="btn-outline btn-sm" data-edit-disp="' + esc(dd.id) + '">Edit</button>' : '') +
              (canW ? '<button type="button" class="btn-danger btn-sm" data-del-disp="' + esc(dd.id) + '">Hapus</button>' : '') +
              '</div></td></tr>';
          }).join('') : '<tr><td colspan="4" style="text-align:center;padding:16px;">Belum ada agenda surat disposisi.</td></tr>') +
          '</tbody></table></div></div></div>';
      } else {
        // Tab 1: Buat Surat Resmi (10 Template) + Preview Langsung
        html += '<div class="grid-2" style="align-items:start;">' +
          '<form id="srBuilderForm" class="panel-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<h4 style="margin:0;">' + (state.editLetterId ? 'Edit Naskah Surat Resmi' : 'Studio Persuratan Resmi Nasional') + '</h4>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          (canW ? '<button type="button" class="btn-primary btn-sm" id="btnSrImportTpl">+ Insert Template (.docx / .pdf)</button>' : '') +
          '<button type="button" class="btn-outline btn-sm" id="btnSrResetDraft">Reset / Surat Baru</button>' +
          '</div></div>';

        if (state.importOpen && canW) {
          var im = state.importDraft;
          html += '<div id="srImportTplPanel" class="sub-card" style="margin-bottom:12px;border:1.5px solid var(--accent);background:color-mix(in srgb,var(--accent) 6%,var(--surface));">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
            '<strong style="font-size:0.9rem;">Impor Template Surat Kustom Sekolah (.docx / .pdf / .doc / .txt)</strong>' +
            '<button type="button" class="btn-outline btn-sm" id="btnSrCloseImportTpl">Tutup</button></div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">' +
            '<input type="file" id="srImportFileInp" class="input" accept=".docx,.doc,.pdf,.txt" style="flex:1;min-width:210px;" />' +
            (state.importBusy ? '<span class="badge">Mengekstrak isi dokumen...</span>' : '') +
            '</div>' +
            '<p style="font-size:0.74rem;color:var(--text-muted);margin:0 0 8px;">Pilih file Word (<code>.docx/.doc</code>) atau <code>.pdf</code> — isi otomatis diekstrak menjadi teks &amp; tabel yang <strong>100% bisa diedit</strong>, lalu tersimpan di daftar template sekolah.</p>' +
            (im ? (
              '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Nama Template Baru *</label><input id="srImpName" class="input" value="' + esc(im.name || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">Perihal Default</label><input id="srImpPerihal" class="input" value="' + esc(im.defaultPerihal || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">Mode Header Surat</label><select id="srImpHeader" class="select">' +
              '<option value="meta"' + (im.headerMode === 'meta' ? ' selected' : '') + '>Header Surat Biasa (Nomor / Sifat / Hal / Kepada)</option>' +
              '<option value="titled"' + (im.headerMode === 'titled' ? ' selected' : '') + '>Judul Tengah (SURAT KETERANGAN / TUGAS / BA)</option>' +
              '<option value="none"' + (im.headerMode === 'none' ? ' selected' : '') + '>Langsung Isi (Tanpa Header)</option></select></div>' +
              '<div class="field-group"><label class="field-label">Ukuran Kertas &amp; TTD</label><div style="display:flex;gap:6px;">' +
              '<select id="srImpPaper" class="select" style="width:92px;"><option value="A4"' + (im.paper === 'A4' ? ' selected' : '') + '>A4</option><option value="F4"' + (im.paper === 'F4' ? ' selected' : '') + '>F4</option></select>' +
              '<select id="srImpSig" class="select">' +
              '<option value="single_kepsek"' + (im.signerMode === 'single_kepsek' ? ' selected' : '') + '>Tunggal Kepala Sekolah</option>' +
              '<option value="dual_stempel"' + (im.signerMode === 'dual_stempel' ? ' selected' : '') + '>2 Kolom + Ruang Stempel</option>' +
              '<option value="berita_acara"' + (im.signerMode === 'berita_acara' ? ' selected' : '') + '>Berita Acara (2 Pihak)</option></select></div></div>' +
              '<div class="field-group full"><label class="field-label">Isi Template (Editable — klik token di bawah untuk sisipkan otomatis)</label>' +
              '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px;">' +
              PLACEHOLDER_TOKENS.map(function (tok) { return '<button type="button" class="btn-outline btn-sm" style="padding:2px 6px;font-size:0.68rem;" data-sr-tok="' + esc(tok) + '">' + esc(tok) + '</button>'; }).join('') +
              '</div><textarea id="srImpBody" class="textarea" rows="6">' + esc(im.bodyText || '') + '</textarea></div>' +
              '<div class="field-group full"><label class="field-label">Tabel Ekstraksi (Opsional — kolom dipisah tanda |)</label>' +
              '<textarea id="srImpTable" class="textarea" rows="3" placeholder="No | Uraian | Keterangan">' + esc(im.tableText || '') + '</textarea></div>' +
              '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
              '<button type="button" class="btn-primary btn-sm" id="btnSrSaveImportedTpl">Simpan ke Daftar Template &amp; Pakai</button>' +
              '<button type="button" class="btn-outline btn-sm" id="btnSrCancelImportTpl">Batal</button>' +
              '</div>'
            ) : '') +
            '</div>';
        }

        html += '<div class="field-group"><label class="field-label">1. Pilih Template Naskah Dinas (10 Standar Sekolah' + (customCount ? (' + ' + customCount + ' Kustom') : '') + ')</label>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<select id="srTplSelect" class="select" style="flex:1;min-width:220px;">' +
          '<optgroup label="10 Template Standar Nasional">' +
          LETTER_TEMPLATES.map(function (t) { return '<option value="' + t.id + '" ' + (t.id === d.tplId ? 'selected' : '') + '>' + esc(t.cat + ' — ' + t.name) + '</option>'; }).join('') +
          '</optgroup>' +
          (customCount ? (
            '<optgroup label="Template Kustom Sekolah (' + customCount + ')">' +
            state.customTemplates.map(function (ct) { return '<option value="' + esc(ct.id) + '" ' + (ct.id === d.tplId ? 'selected' : '') + '>' + esc((ct.cat || 'Kustom Sekolah') + ' — ' + ct.name) + '</option>'; }).join('') +
            '</optgroup>'
          ) : '') +
          '</select>' +
          (tpl.isCustom && canW ? '<button type="button" class="btn-outline btn-sm" id="btnSrUpdateCustomTpl" title="Simpan perubahan isi ke template kustom ini">Simpan Template</button><button type="button" class="btn-danger btn-sm" id="btnSrDelCustomTpl" title="Hapus template kustom ini">Hapus Template</button>' : '') +
          '</div></div>' +
          '<div class="grid-2" style="margin-top:8px;">' +
          '<div class="field-group"><label class="field-label">Kode Klasifikasi Preset</label><select id="srClassPreset" class="select">' +
          CLASSIFICATION_PRESETS.map(function (p) { return '<option value="' + p.code + '" ' + ((presetHit ? d.classCode : 'CUSTOM') === p.code ? 'selected' : '') + '>' + esc(p.label) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field-group"><label class="field-label">Kode Klasifikasi &amp; Unit (Bisa Isi Sendiri)</label><div style="display:flex;gap:6px;"><input id="srClassCodeInp" class="input" value="' + esc(d.classCode) + '" placeholder="400.3.5 / 421.3" /><input id="srSchoolCodeInp" class="input" value="' + esc(d.schoolMailCode) + '" placeholder="Kode Sekolah" /></div></div>' +
          '<div class="field-group"><label class="field-label">No. Urut &amp; Tanggal Surat</label><div style="display:flex;gap:6px;"><input id="srSeqInp" type="number" min="1" class="input" style="width:76px;" value="' + esc(d.seq) + '" /><input id="srDateInp" type="date" class="input" value="' + esc(d.dateIso) + '" /></div></div>' +
          '<div class="field-group"><label class="field-label">Sifat &amp; Lampiran</label><div style="display:flex;gap:6px;"><select id="srSifatSel" class="select" style="width:120px;">' +
          SIFAT_LIST.map(function (sf) { return '<option ' + (d.sifat === sf ? 'selected' : '') + '>' + esc(sf) + '</option>'; }).join('') +
          '</select><input id="srLampInp" class="input" value="' + esc(d.lampiran) + '" placeholder="- / 1 berkas" /></div></div>' +
          '<div class="field-group"><label class="field-label">Watermark Cetak (Opsional)</label><select id="srWmSel" class="select">' +
          WATERMARK_OPTIONS.map(function (wm) { return '<option value="' + esc(wm) + '"' + ((d.watermarkText || '') === wm ? ' selected' : '') + '>' + (wm ? esc('Watermark: ' + wm) : 'Tanpa Watermark') + '</option>'; }).join('') +
          '</select></div>' +
          '</div>' +
          '<div class="field-group" style="margin-top:8px;"><label class="field-label">Nomor Surat Resmi (Otomatis Terisi, Dapat Diubah Bebas Sesuai Kebijakan Sekolah)</label>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;"><input id="srMailNumberInp" class="input" style="flex:1;min-width:190px;font-family:var(--font-mono);font-weight:700;" value="' + esc(d.mailNumber) + '" required />' +
          '<button type="button" class="btn-outline btn-sm" id="btnNextMailNo">Ambil No. Berikutnya (MAX+1)</button></div></div>';

        if (tpl.usesStudent && state.students.length) {
          html += '<div class="field-group" style="margin-top:8px;"><label class="field-label">Tarik Otomatis Data Siswa dari Buku Induk</label>' +
            '<select id="srPickStudent" class="select"><option value="">-- Pilih Siswa untuk Auto-Isi --</option>' +
            state.students.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name + ' (' + (s.className || '-') + ' • NIS ' + (s.nis || '-') + ')') + '</option>'; }).join('') +
            '</select></div>';
        }
        if (tpl.usesStaff && state.staff.length) {
          html += '<div class="field-group" style="margin-top:8px;"><label class="field-label">Tarik Otomatis Pegawai / Guru dari Direktori GTK</label>' +
            '<select id="srPickStaff" class="select"><option value="">-- Pilih Guru / Tendik --</option>' +
            state.staff.map(function (g) { return '<option value="' + esc(g.id) + '">' + esc(g.name + (g.nip ? ' (NIP ' + g.nip + ')' : '')) + '</option>'; }).join('') +
            '</select></div>';
        }

        html += '<div class="grid-2" style="margin-top:8px;">' +
          '<div class="field-group full"><label class="field-label">Hal / Perihal Surat</label><input id="srSubjectInp" class="input" required value="' + esc(d.subject) + '" /></div>' +
          '<div class="field-group"><label class="field-label">Kepada Yth. (Tujuan Surat)</label><input id="srRecipientInp" class="input" value="' + esc(d.recipient) + '" /></div>' +
          '<div class="field-group"><label class="field-label">Di (Kota / Tempat Tujuan)</label><input id="srRecipientPlaceInp" class="input" value="' + esc(d.recipientPlace) + '" /></div>' +
          '</div><div class="grid-2" style="margin-top:8px;">';

        (tpl.fields || []).forEach(function (f) {
          var cls = 'field-group' + (f.full ? ' full' : '');
          var val = d[f.k] != null ? d[f.k] : '';
          html += '<div class="' + cls + '"><label class="field-label">' + esc(f.l) + '</label>';
          if (f.t === 'textarea') {
            if (tpl.isCustom && f.k === 'customBody') {
              html += '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px;">' +
                PLACEHOLDER_TOKENS.map(function (tok) { return '<button type="button" class="btn-outline btn-sm" style="padding:2px 6px;font-size:0.68rem;" data-sr-draft-tok="' + esc(tok) + '">' + esc(tok) + '</button>'; }).join('') +
                '</div>';
            }
            html += '<textarea class="textarea" rows="' + (tpl.isCustom && f.k === 'customBody' ? '6' : '3') + '" data-sr-field="' + esc(f.k) + '">' + esc(val) + '</textarea>';
          } else {
            html += '<input class="input" type="' + esc(f.t || 'text') + '" data-sr-field="' + esc(f.k) + '" value="' + esc(val) + '" placeholder="' + esc(f.ph || '') + '" />';
          }
          html += '</div>';
        });

        html += '<div class="field-group full"><label class="field-label">Tembusan (Opsional, 1 baris per item)</label><textarea id="srCcInp" class="textarea" rows="2" placeholder="1. Arsip">' + esc(d.ccText || '') + '</textarea></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">' +
          '<button type="submit" class="btn-primary btn-sm" id="btnSrSavePrint">Simpan Agenda &amp; Cetak PDF (' + tpl.paper + ' + QR)</button>' +
          '<button type="button" class="btn-outline btn-sm" id="btnSrExportWord">Ekspor Word (.doc)</button>' +
          (canW ? '<button type="button" class="btn-outline btn-sm" id="btnSrSaveOnly">Simpan Saja ke Agenda</button>' : '') +
          '</div></form>' +
          '<div class="panel-card" style="overflow-x:auto;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong>Pratinjau Naskah Dinas Langsung</strong><span class="badge">' + esc(tpl.paper) + ' Resmi</span></div>' +
          '<div id="srLivePreview" style="background:#fff;color:#0f172a;padding:18px;border:1px solid #cbd5e1;border-radius:8px;font-family:\'Times New Roman\',Times,serif;font-size:10.5pt;line-height:1.45;min-width:290px;">' +
          composeLetterDocumentHtml(tpl, d, buildCtx()) +
          '</div></div></div>';
      }

      html += '</div>';
      hostEl.innerHTML = html;
      bindEvents();
    }

    function regenerateMailNumberIfAuto() {
      if (state.customNumberEdited) return;
      state.draft.mailNumber = buildLetterNumber({
        seq: state.draft.seq,
        classCode: state.draft.classCode,
        schoolMailCode: state.draft.schoolMailCode,
        dateIso: state.draft.dateIso,
        pattern: state.settings.numberPattern
      });
      var inp = hostEl.querySelector('#srMailNumberInp');
      if (inp) inp.value = state.draft.mailNumber;
    }

    function persistCurrentLetter() {
      var tplNow = resolveTpl(state.draft.tplId, state.draft.customTplSnapshot);
      var rec = Object.assign({}, state.draft, {
        templateId: state.draft.tplId,
        updatedAt: new Date().toISOString(),
        createdAt: state.draft.createdAt || new Date().toISOString()
      });
      if (tplNow && tplNow.isCustom) {
        rec.customTplSnapshot = {
          id: tplNow.id,
          name: tplNow.name,
          cat: tplNow.cat || 'Kustom Sekolah',
          paper: tplNow.paper || 'A4',
          headerMode: state.draft.headerMode || tplNow.headerMode || 'meta',
          signerMode: tplNow.signerMode || 'single_kepsek',
          defaultClass: state.draft.classCode || tplNow.defaultClass || '400.3.5',
          defaultSifat: state.draft.sifat || tplNow.defaultSifat || 'Biasa',
          defaultPerihal: state.draft.subject || tplNow.defaultPerihal || tplNow.name,
          bodyText: state.draft.customBody != null ? state.draft.customBody : (tplNow.bodyText || ''),
          tableText: state.draft.customTableText != null ? state.draft.customTableText : (tplNow.tableText || ''),
          ccText: state.draft.ccText || '',
          sourceName: tplNow.sourceName || ''
        };
      } else {
        delete rec.customTplSnapshot;
      }
      if (!adapter.canWrite()) return Promise.resolve(rec);
      return adapter.saveLetter(rec).then(function (saved) {
        var r = saved || rec;
        var hit = state.letters.some(function (x) { return x.id === r.id; });
        state.letters = hit ? state.letters.map(function (x) { return x.id === r.id ? r : x; }) : [r].concat(state.letters);
        state.seq = nextLetterSeq(state.letters, Math.max(state.seq, (Number(r.seq) || 0) + 1));
        state.editLetterId = r.id;
        return r;
      });
    }

    function bindEvents() {
      hostEl.querySelectorAll('[data-sr-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.subTab = b.getAttribute('data-sr-tab');
          render();
        });
      });

      var cfgForm = hostEl.querySelector('#srCfgForm');
      if (cfgForm) cfgForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!adapter.canWrite()) return;
        var patch = {
          instansiInduk: (hostEl.querySelector('#srCfgInstansi').value || '').trim(),
          bidangDinas: (hostEl.querySelector('#srCfgDinas').value || '').trim(),
          defaultClassCode: (hostEl.querySelector('#srCfgKlas').value || '').trim() || '400.3.5',
          schoolMailCode: (hostEl.querySelector('#srCfgKode').value || '').trim(),
          numberPattern: (hostEl.querySelector('#srCfgPattern').value || '').trim() || DEFAULT_LETTER_SETTINGS.numberPattern,
          postalCode: (hostEl.querySelector('#srCfgPos').value || '').trim(),
          phone: (hostEl.querySelector('#srCfgPhone').value || '').trim(),
          email: (hostEl.querySelector('#srCfgEmail').value || '').trim(),
          website: (hostEl.querySelector('#srCfgWeb').value || '').trim()
        };
        adapter.saveSettings(patch).then(function (saved) {
          state.settings = Object.assign({}, DEFAULT_LETTER_SETTINGS, saved || patch);
          if (!state.customNumberEdited) {
            state.draft.classCode = state.settings.defaultClassCode;
            state.draft.schoolMailCode = state.settings.schoolMailCode || defaultSchoolCode(adapter.getSchool());
            regenerateMailNumberIfAuto();
          }
          adapter.toast('Tersimpan', 'Pengaturan Kop & pola penomoran surat diperbarui.');
        });
      });

      var btnImportOpen = hostEl.querySelector('#btnSrImportTpl');
      if (btnImportOpen) btnImportOpen.addEventListener('click', function () {
        state.importOpen = !state.importOpen;
        if (!state.importOpen) { state.importDraft = null; state.importBusy = false; }
        render();
      });

      function closeImportPanel() {
        state.importOpen = false;
        state.importDraft = null;
        state.importBusy = false;
        render();
      }
      var btnCloseImp = hostEl.querySelector('#btnSrCloseImportTpl');
      if (btnCloseImp) btnCloseImp.addEventListener('click', closeImportPanel);
      var btnCancelImp = hostEl.querySelector('#btnSrCancelImportTpl');
      if (btnCancelImp) btnCancelImp.addEventListener('click', closeImportPanel);

      var impFileInp = hostEl.querySelector('#srImportFileInp');
      if (impFileInp) impFileInp.addEventListener('change', function () {
        var f = impFileInp.files && impFileInp.files[0];
        if (!f) return;
        state.importBusy = true;
        render();
        extractTemplateFromFile(f).then(function (draftObj) {
          state.importDraft = draftObj;
          state.importBusy = false;
          render();
          adapter.toast('Berkas Diekstrak', f.name + ' siap diedit & disimpan ke daftar template.');
        }).catch(function (err) {
          state.importBusy = false;
          render();
          adapter.toast('Gagal Membaca Berkas', (err && err.message) || 'Pastikan berkas .docx, .doc, .pdf, atau .txt valid.');
        });
      });

      var impBindings = [
        ['#srImpName', 'name'],
        ['#srImpPerihal', 'defaultPerihal'],
        ['#srImpHeader', 'headerMode'],
        ['#srImpPaper', 'paper'],
        ['#srImpSig', 'signerMode'],
        ['#srImpBody', 'bodyText'],
        ['#srImpTable', 'tableText']
      ];
      impBindings.forEach(function (pair) {
        var el = hostEl.querySelector(pair[0]);
        if (!el) return;
        var evName = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(evName, function () {
          if (state.importDraft) state.importDraft[pair[1]] = el.value;
        });
      });

      hostEl.querySelectorAll('[data-sr-tok]').forEach(function (b) {
        b.addEventListener('click', function () {
          var tok = b.getAttribute('data-sr-tok') || '';
          var ta = hostEl.querySelector('#srImpBody');
          if (!ta || !state.importDraft) return;
          var sPos = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
          var ePos = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length;
          ta.value = ta.value.slice(0, sPos) + tok + ta.value.slice(ePos);
          state.importDraft.bodyText = ta.value;
          ta.focus();
          ta.setSelectionRange(sPos + tok.length, sPos + tok.length);
        });
      });

      hostEl.querySelectorAll('[data-sr-draft-tok]').forEach(function (b) {
        b.addEventListener('click', function () {
          var tok = b.getAttribute('data-sr-draft-tok') || '';
          var ta = hostEl.querySelector('[data-sr-field="customBody"]');
          if (!ta) return;
          var sPos = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
          var ePos = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length;
          ta.value = ta.value.slice(0, sPos) + tok + ta.value.slice(ePos);
          state.draft.customBody = ta.value;
          updatePreviewOnly();
          ta.focus();
          ta.setSelectionRange(sPos + tok.length, sPos + tok.length);
        });
      });

      var btnSaveImp = hostEl.querySelector('#btnSrSaveImportedTpl');
      if (btnSaveImp) btnSaveImp.addEventListener('click', function () {
        var im = state.importDraft;
        if (!im) return;
        var nm = String(im.name || '').trim();
        if (!nm) {
          adapter.toast('Nama Wajib Diisi', 'Isi nama template baru terlebih dahulu.');
          var ni = hostEl.querySelector('#srImpName');
          if (ni) ni.focus();
          return;
        }
        var newTpl = {
          id: 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
          name: nm,
          cat: 'Kustom Sekolah',
          defaultPerihal: String(im.defaultPerihal || nm).trim(),
          headerMode: im.headerMode || 'meta',
          paper: String(im.paper || 'A4').toUpperCase() === 'F4' ? 'F4' : 'A4',
          signerMode: im.signerMode || 'single_kepsek',
          defaultClass: im.defaultClass || state.settings.defaultClassCode || '400.3.5',
          defaultSifat: im.defaultSifat || 'Biasa',
          bodyText: String(im.bodyText || ''),
          tableText: String(im.tableText || ''),
          ccText: String(im.ccText || ''),
          sourceName: im.sourceName || '',
          createdAt: new Date().toISOString()
        };
        state.customTemplates = state.customTemplates.concat([newTpl]);
        saveCustomTemplates(state.customTemplates);
        var keepSeq = state.draft.seq;
        var keepDate = state.draft.dateIso;
        state.editLetterId = null;
        state.importOpen = false;
        state.importDraft = null;
        state.importBusy = false;
        state.customNumberEdited = false;
        state.draft = createEmptyDraft(newTpl.id, { seq: keepSeq, dateIso: keepDate });
        render();
        adapter.toast('Template Kustom Tersimpan', '"' + nm + '" ditambahkan ke daftar template & siap dipakai.');
      });

      var btnUpdCustom = hostEl.querySelector('#btnSrUpdateCustomTpl');
      if (btnUpdCustom) btnUpdCustom.addEventListener('click', function () {
        var idx = state.customTemplates.findIndex(function (x) { return x.id === state.draft.tplId; });
        if (idx < 0) return;
        var cur = state.customTemplates[idx];
        var updated = Object.assign({}, cur, {
          defaultPerihal: state.draft.subject || cur.defaultPerihal,
          defaultClass: state.draft.classCode || cur.defaultClass,
          defaultSifat: state.draft.sifat || cur.defaultSifat,
          headerMode: state.draft.headerMode || cur.headerMode || 'meta',
          bodyText: state.draft.customBody != null ? state.draft.customBody : cur.bodyText,
          tableText: state.draft.customTableText != null ? state.draft.customTableText : cur.tableText,
          ccText: state.draft.ccText != null ? state.draft.ccText : cur.ccText,
          updatedAt: new Date().toISOString()
        });
        state.customTemplates = state.customTemplates.map(function (x, i) { return i === idx ? updated : x; });
        saveCustomTemplates(state.customTemplates);
        render();
        adapter.toast('Template Diperbarui', 'Perubahan isi disimpan ke template "' + updated.name + '".');
      });

      var btnDelCustom = hostEl.querySelector('#btnSrDelCustomTpl');
      if (btnDelCustom) btnDelCustom.addEventListener('click', function () {
        var cur = state.customTemplates.find(function (x) { return x.id === state.draft.tplId; });
        if (!cur) return;
        adapter.confirm('Hapus Template Kustom', 'Hapus template "' + cur.name + '" dari daftar template sekolah? (Arsip surat yang sudah dicetak tetap aman.)', function () {
          state.customTemplates = state.customTemplates.filter(function (x) { return x.id !== cur.id; });
          saveCustomTemplates(state.customTemplates);
          state.editLetterId = null;
          state.customNumberEdited = false;
          state.draft = createEmptyDraft('undangan');
          render();
          adapter.toast('Template Dihapus', cur.name);
        });
      });

      var tplSel = hostEl.querySelector('#srTplSelect');
      if (tplSel) tplSel.addEventListener('change', function () {
        var keepSeq = state.draft.seq;
        var keepDate = state.draft.dateIso;
        var customNum = state.customNumberEdited ? state.draft.mailNumber : '';
        state.draft = createEmptyDraft(tplSel.value, { seq: keepSeq, dateIso: keepDate });
        if (customNum) state.draft.mailNumber = customNum;
        render();
      });

      var clsPre = hostEl.querySelector('#srClassPreset');
      if (clsPre) clsPre.addEventListener('change', function () {
        if (clsPre.value !== 'CUSTOM') {
          state.draft.classCode = clsPre.value;
          var ci = hostEl.querySelector('#srClassCodeInp');
          if (ci) ci.value = clsPre.value;
          regenerateMailNumberIfAuto();
          updatePreviewOnly();
        } else {
          var ci2 = hostEl.querySelector('#srClassCodeInp');
          if (ci2) ci2.focus();
        }
      });

      var clsInp = hostEl.querySelector('#srClassCodeInp');
      if (clsInp) clsInp.addEventListener('input', function () {
        state.draft.classCode = clsInp.value;
        regenerateMailNumberIfAuto();
        updatePreviewOnly();
      });

      var schCodeInp = hostEl.querySelector('#srSchoolCodeInp');
      if (schCodeInp) schCodeInp.addEventListener('input', function () {
        state.draft.schoolMailCode = schCodeInp.value;
        regenerateMailNumberIfAuto();
        updatePreviewOnly();
      });

      var seqInp = hostEl.querySelector('#srSeqInp');
      if (seqInp) seqInp.addEventListener('input', function () {
        state.draft.seq = Math.max(1, Number(seqInp.value) || 1);
        regenerateMailNumberIfAuto();
        updatePreviewOnly();
      });

      var dtInp = hostEl.querySelector('#srDateInp');
      if (dtInp) dtInp.addEventListener('change', function () {
        state.draft.dateIso = dtInp.value || todayIso();
        regenerateMailNumberIfAuto();
        updatePreviewOnly();
      });

      var sifatSel = hostEl.querySelector('#srSifatSel');
      if (sifatSel) sifatSel.addEventListener('change', function () { state.draft.sifat = sifatSel.value; updatePreviewOnly(); });

      var lampInp = hostEl.querySelector('#srLampInp');
      if (lampInp) lampInp.addEventListener('input', function () { state.draft.lampiran = lampInp.value; updatePreviewOnly(); });

      var wmSel = hostEl.querySelector('#srWmSel');
      if (wmSel) wmSel.addEventListener('change', function () { state.draft.watermarkText = wmSel.value; updatePreviewOnly(); });

      var mailNoInp = hostEl.querySelector('#srMailNumberInp');
      if (mailNoInp) mailNoInp.addEventListener('input', function () {
        state.customNumberEdited = true;
        state.draft.mailNumber = mailNoInp.value;
        updatePreviewOnly();
      });

      var btnNextNo = hostEl.querySelector('#btnNextMailNo');
      if (btnNextNo) btnNextNo.addEventListener('click', function () {
        state.customNumberEdited = false;
        var nextSq = nextLetterSeq(state.letters, state.seq + 1);
        state.seq = nextSq;
        state.draft.seq = nextSq;
        if (seqInp) seqInp.value = String(nextSq);
        regenerateMailNumberIfAuto();
        updatePreviewOnly();
      });

      var btnReset = hostEl.querySelector('#btnSrResetDraft');
      if (btnReset) btnReset.addEventListener('click', function () {
        state.editLetterId = null;
        state.customNumberEdited = false;
        state.draft = createEmptyDraft(state.draft.tplId);
        render();
      });

      var pickStu = hostEl.querySelector('#srPickStudent');
      if (pickStu) pickStu.addEventListener('change', function () {
        var stu = state.students.find(function (x) { return String(x.id) === String(pickStu.value); });
        if (!stu) return;
        state.draft.targetName = stu.name || '';
        state.draft.targetNis = (stu.nis || '-') + (stu.nisn ? ' / ' + stu.nisn : '');
        state.draft.targetBirth = stu.birthDate || '-';
        state.draft.targetClass = stu.className || '-';
        state.draft.parentName = stu.parentName || ('Orang Tua/Wali ' + (stu.name || ''));
        render();
      });

      var pickStaff = hostEl.querySelector('#srPickStaff');
      if (pickStaff) pickStaff.addEventListener('change', function () {
        var g = state.staff.find(function (x) { return String(x.id) === String(pickStaff.value); });
        if (!g) return;
        state.draft.assigneeName = g.name || '';
        state.draft.assigneeNip = g.nip || '-';
        state.draft.assigneeRole = g.role || g.position || 'Guru / Tendik';
        render();
      });

      var subjInp = hostEl.querySelector('#srSubjectInp');
      if (subjInp) subjInp.addEventListener('input', function () { state.draft.subject = subjInp.value; updatePreviewOnly(); });
      var recInp = hostEl.querySelector('#srRecipientInp');
      if (recInp) recInp.addEventListener('input', function () { state.draft.recipient = recInp.value; updatePreviewOnly(); });
      var recPInp = hostEl.querySelector('#srRecipientPlaceInp');
      if (recPInp) recPInp.addEventListener('input', function () { state.draft.recipientPlace = recPInp.value; updatePreviewOnly(); });
      var ccInp = hostEl.querySelector('#srCcInp');
      if (ccInp) ccInp.addEventListener('input', function () { state.draft.ccText = ccInp.value; updatePreviewOnly(); });

      hostEl.querySelectorAll('[data-sr-field]').forEach(function (el) {
        el.addEventListener('input', function () {
          state.draft[el.getAttribute('data-sr-field')] = el.value;
          updatePreviewOnly();
        });
      });

      var bForm = hostEl.querySelector('#srBuilderForm');
      if (bForm) bForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var tplNow = resolveTpl(state.draft.tplId, state.draft.customTplSnapshot);
        var fullHtml = composeLetterDocumentHtml(tplNow, state.draft, buildCtx());
        persistCurrentLetter().then(function () {
          adapter.printDoc(state.draft.subject || tplNow.name, fullHtml, { paper: tplNow.paper || 'A4' });
          adapter.toast('Surat Tercatat & Dicetak', state.draft.mailNumber);
          render();
        });
      });

      var btnWord = hostEl.querySelector('#btnSrExportWord');
      if (btnWord) btnWord.addEventListener('click', function () {
        var tplNow = resolveTpl(state.draft.tplId, state.draft.customTplSnapshot);
        var fullHtml = composeLetterDocumentHtml(tplNow, state.draft, buildCtx());
        var cleanFn = String(state.draft.subject || tplNow.name || 'Surat_Resmi').replace(/[^\w\s-]/g, '').replace(/\s+/g, '_');
        persistCurrentLetter().then(function () {
          exportWordHtmlFile(cleanFn, state.draft.subject || tplNow.name, fullHtml, tplNow.paper || 'A4');
          adapter.toast('Word (.doc) Diunduh', cleanFn + '.doc');
        });
      });

      var btnSaveOnly = hostEl.querySelector('#btnSrSaveOnly');
      if (btnSaveOnly) btnSaveOnly.addEventListener('click', function () {
        if (!adapter.canWrite()) return;
        persistCurrentLetter().then(function () {
          adapter.toast('Disimpan ke Agenda', state.draft.mailNumber);
          render();
        });
      });

      // Buku Agenda Surat Keluar actions
      var sInp = hostEl.querySelector('#srSearchInp');
      if (sInp) sInp.addEventListener('input', function () {
        state.searchQ = sInp.value;
        render();
        var nx = hostEl.querySelector('#srSearchInp');
        if (nx) { nx.focus(); nx.setSelectionRange(nx.value.length, nx.value.length); }
      });

      hostEl.querySelectorAll('[data-sr-reprint]').forEach(function (b) {
        b.addEventListener('click', function () {
          var rec = state.letters.find(function (x) { return x.id === b.getAttribute('data-sr-reprint'); });
          if (!rec) return;
          var tObj = resolveTpl(rec.tplId || rec.templateId, rec.customTplSnapshot);
          adapter.printDoc(rec.subject || tObj.name, composeLetterDocumentHtml(tObj, rec, buildCtx()), { paper: tObj.paper || 'A4' });
        });
      });

      hostEl.querySelectorAll('[data-sr-reword]').forEach(function (b) {
        b.addEventListener('click', function () {
          var rec = state.letters.find(function (x) { return x.id === b.getAttribute('data-sr-reword'); });
          if (!rec) return;
          var tObj = resolveTpl(rec.tplId || rec.templateId, rec.customTplSnapshot);
          exportWordHtmlFile(String(rec.subject || 'Surat').replace(/[^\w-]+/g, '_'), rec.subject, composeLetterDocumentHtml(tObj, rec, buildCtx()), tObj.paper || 'A4');
        });
      });

      hostEl.querySelectorAll('[data-sr-edit]').forEach(function (b) {
        b.addEventListener('click', function () {
          var rec = state.letters.find(function (x) { return x.id === b.getAttribute('data-sr-edit'); });
          if (!rec) return;
          state.editLetterId = rec.id;
          state.customNumberEdited = true;
          state.draft = Object.assign(createEmptyDraft(rec.tplId || rec.templateId, rec), rec, { tplId: rec.tplId || rec.templateId });
          state.subTab = 'buat';
          render();
        });
      });

      hostEl.querySelectorAll('[data-sr-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-sr-del');
          var rec = state.letters.find(function (x) { return x.id === id; });
          adapter.confirm('Hapus Arsip Surat Keluar', 'Hapus surat "' + (rec ? rec.mailNumber + ' — ' + rec.subject : id) + '" dari Buku Agenda?', function () {
            adapter.deleteLetter(id).then(function () {
              state.letters = state.letters.filter(function (x) { return x.id !== id; });
              adapter.toast('Dihapus', rec ? rec.mailNumber : id);
              render();
            });
          });
        });
      });

      var btnPrOut = hostEl.querySelector('#btnSrPrintAgendaOut');
      if (btnPrOut) btnPrOut.addEventListener('click', function () {
        var tbl = buildFullKopHtml(adapter.getSchool(), state.settings) +
          '<h3 style="text-align:center;margin:4px 0 10px">BUKU AGENDA SURAT KELUAR</h3>' +
          '<table class="rpt"><thead><tr><th>No</th><th>Nomor Surat</th><th>Tanggal</th><th>Klasifikasi &amp; Jenis</th><th>Kepada / Tujuan</th><th>Perihal</th></tr></thead><tbody>' +
          state.letters.map(function (it, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(it.mailNumber) + '</strong></td><td>' + esc(formatLongDateId(it.dateIso)) + '</td><td>' + esc(it.classCode || '-') + ' / ' + esc(resolveTpl(it.tplId || it.templateId, it.customTplSnapshot).name) + '</td><td>' + esc(it.recipient || '-') + '</td><td>' + esc(it.subject) + '</td></tr>';
          }).join('') + '</tbody></table>';
        adapter.printDoc('Buku Agenda Surat Keluar', tbl, { paper: 'F4', landscape: true });
      });

      var btnCsvOut = hostEl.querySelector('#btnSrCsvOut');
      if (btnCsvOut) btnCsvOut.addEventListener('click', function () {
        adapter.exportCsv('buku_agenda_surat_keluar.csv', ['NomorSurat', 'Tanggal', 'Klasifikasi', 'Sifat', 'Template', 'Tujuan', 'Perihal'], state.letters.map(function (it) {
          return [it.mailNumber, it.dateIso, it.classCode || '', it.sifat || 'Biasa', resolveTpl(it.tplId || it.templateId, it.customTplSnapshot).name, it.recipient || '', it.subject || ''];
        }));
      });

      // E-Disposisi Surat Masuk events
      var btnCancelD = hostEl.querySelector('#btnCancelEditDisp');
      if (btnCancelD) btnCancelD.addEventListener('click', function () { state.editDispId = null; render(); });

      var dispForm = hostEl.querySelector('#dispForm');
      if (dispForm) dispForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!adapter.canDispose()) return;
        var dId = state.editDispId;
        var old = dId ? state.dispositions.find(function (x) { return x.id === dId; }) : null;
        var checkedInstr = [];
        hostEl.querySelectorAll('input[name="dInstr"]:checked').forEach(function (chk) { checkedInstr.push(chk.value); });
        var rec = {
          id: dId || ('dsp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5)),
          agendaNo: (hostEl.querySelector('#dAgendaNo').value || '').trim() || nextAgendaNo(state.dispositions, todayIso()),
          classCode: (hostEl.querySelector('#dClassCode').value || '').trim() || state.settings.defaultClassCode,
          urgency: hostEl.querySelector('#dUrgency').value || 'Biasa',
          mailNumber: (hostEl.querySelector('#dMailNo').value || '').trim() || '-',
          sender: (hostEl.querySelector('#dSender').value || '').trim() || 'Eksternal',
          letterDate: hostEl.querySelector('#dLetterDate').value || todayIso(),
          receivedDate: hostEl.querySelector('#dRecvDate').value || todayIso(),
          subject: (hostEl.querySelector('#dSubj').value || '').trim(),
          target: (hostEl.querySelector('#dTarget').value || '').trim() || 'Waka / TU',
          instructions: checkedInstr,
          note: (hostEl.querySelector('#dNote').value || '').trim(),
          status: old ? old.status : (checkedInstr.length ? 'Didisposisi' : 'Baru')
        };
        if (!rec.subject) return;
        state.editDispId = null;
        adapter.saveDisposition(rec).then(function (saved) {
          var s = saved || rec;
          var hit = state.dispositions.some(function (x) { return x.id === s.id; });
          state.dispositions = hit ? state.dispositions.map(function (x) { return x.id === s.id ? s : x; }) : [s].concat(state.dispositions);
          adapter.toast('Disposisi Tersimpan', s.agendaNo + ' — ' + s.subject);
          render();
        });
      });

      hostEl.querySelectorAll('[data-print-disp]').forEach(function (b) {
        b.addEventListener('click', function () {
          var rec = state.dispositions.find(function (x) { return x.id === b.getAttribute('data-print-disp'); });
          if (!rec) return;
          adapter.printDoc('Lembar Disposisi ' + (rec.agendaNo || rec.mailNumber), buildDispositionPrintHtml(rec, adapter.getSchool(), state.settings), { paper: 'A4' });
        });
      });

      hostEl.querySelectorAll('[data-edit-disp]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.editDispId = b.getAttribute('data-edit-disp');
          render();
        });
      });

      hostEl.querySelectorAll('[data-adv-disp]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!adapter.canDispose()) return;
          var rec = state.dispositions.find(function (x) { return x.id === b.getAttribute('data-adv-disp'); });
          if (!rec) return;
          var seq = ['Baru', 'Didisposisi', 'Ditindaklanjuti', 'Selesai'];
          var nextRec = Object.assign({}, rec, { status: seq[Math.min(seq.length - 1, seq.indexOf(rec.status || 'Baru') + 1)] });
          adapter.saveDisposition(nextRec).then(function () {
            state.dispositions = state.dispositions.map(function (x) { return x.id === nextRec.id ? nextRec : x; });
            render();
          });
        });
      });

      hostEl.querySelectorAll('[data-del-disp]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-del-disp');
          var rec = state.dispositions.find(function (x) { return x.id === id; });
          adapter.confirm('Hapus Disposisi Surat Masuk', 'Hapus agenda "' + (rec ? rec.subject : id) + '"?', function () {
            adapter.deleteDisposition(id).then(function () {
              state.dispositions = state.dispositions.filter(function (x) { return x.id !== id; });
              if (state.editDispId === id) state.editDispId = null;
              render();
            });
          });
        });
      });

      var btnPrIn = hostEl.querySelector('#btnSrPrintAgendaIn');
      if (btnPrIn) btnPrIn.addEventListener('click', function () {
        var tbl = buildFullKopHtml(adapter.getSchool(), state.settings) +
          '<h3 style="text-align:center;margin:4px 0 10px">BUKU AGENDA SURAT MASUK &amp; E-DISPOSISI</h3>' +
          '<table class="rpt"><thead><tr><th>No</th><th>No. Agenda</th><th>Tgl Terima</th><th>No. &amp; Pengirim Surat</th><th>Perihal</th><th>Tujuan &amp; Status</th></tr></thead><tbody>' +
          state.dispositions.map(function (it, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(it.agendaNo || '-') + '</strong></td><td>' + esc(formatLongDateId(it.receivedDate || todayIso())) + '</td><td>' + esc(it.mailNumber || '-') + '<br><small>' + esc(it.sender || '-') + '</small></td><td>' + esc(it.subject || '-') + '</td><td>' + esc(it.target || '-') + ' (' + esc(it.status || 'Baru') + ')</td></tr>';
          }).join('') + '</tbody></table>';
        adapter.printDoc('Buku Agenda Surat Masuk', tbl, { paper: 'F4', landscape: true });
      });

      var btnCsvIn = hostEl.querySelector('#btnSrCsvIn');
      if (btnCsvIn) btnCsvIn.addEventListener('click', function () {
        adapter.exportCsv('buku_agenda_surat_masuk.csv', ['NoAgenda', 'NoSurat', 'TglSurat', 'TglTerima', 'Klasifikasi', 'Sifat', 'Pengirim', 'Perihal', 'DisposisiKepada', 'Status', 'Catatan'], state.dispositions.map(function (it) {
          return [it.agendaNo || '', it.mailNumber || '', it.letterDate || '', it.receivedDate || '', it.classCode || '', it.urgency || 'Biasa', it.sender || '', it.subject || '', it.target || '', it.status || 'Baru', it.note || ''];
        }));
      });
    }

    render();
    adapter.loadAll().then(function (loaded) {
      if (!loaded) return;
      if (Array.isArray(loaded.letters)) state.letters = loaded.letters;
      if (Array.isArray(loaded.dispositions)) state.dispositions = loaded.dispositions;
      if (loaded.settings) state.settings = Object.assign({}, DEFAULT_LETTER_SETTINGS, loaded.settings);
      if (Array.isArray(loaded.students) && loaded.students.length) {
        state.students = loaded.students.map(function (s) {
          return { id: s.id, name: s.name, nis: s.nis, nisn: s.nisn, className: s.class_name || s.className || '-', birthDate: s.birth_date || '', parentPhone: s.parent_phone || '' };
        });
      }
      if (loaded.seq) state.seq = loaded.seq;
      if (!state.customNumberEdited) {
        state.draft.seq = state.seq;
        state.draft.classCode = state.settings.defaultClassCode || state.draft.classCode;
        state.draft.schoolMailCode = state.settings.schoolMailCode || state.draft.schoolMailCode;
        regenerateMailNumberIfAuto();
      }
      render();
    }).catch(function () {});

    return {
      getState: function () { return state; },
      render: render,
      buildLetterNumber: buildLetterNumber
    };
  }

  global.SimSuratResmi = {
    CLASSIFICATION_PRESETS: CLASSIFICATION_PRESETS,
    LETTER_TEMPLATES: LETTER_TEMPLATES,
    CUSTOM_TPL_KEY: CUSTOM_TPL_KEY,
    MAX_TEMPLATE_FILE_BYTES: MAX_TEMPLATE_FILE_BYTES,
    WATERMARK_OPTIONS: WATERMARK_OPTIONS,
    PLACEHOLDER_TOKENS: PLACEHOLDER_TOKENS,
    SIFAT_LIST: SIFAT_LIST,
    DISP_INSTRUCTIONS: DISP_INSTRUCTIONS,
    DEFAULT_LETTER_SETTINGS: DEFAULT_LETTER_SETTINGS,
    buildLetterNumber: buildLetterNumber,
    buildFullKopHtml: buildFullKopHtml,
    composeLetterDocumentHtml: composeLetterDocumentHtml,
    buildDispositionPrintHtml: buildDispositionPrintHtml,
    exportWordHtmlFile: exportWordHtmlFile,
    loadCustomTemplates: loadCustomTemplates,
    saveCustomTemplates: saveCustomTemplates,
    applyPlaceholders: applyPlaceholders,
    buildCustomTemplateObject: buildCustomTemplateObject,
    extractTemplateFromFile: extractTemplateFromFile,
    getAllTemplates: getAllTemplates,
    getTemplateById: getTemplateById,
    mount: mount
  };
})(window);
