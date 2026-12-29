/* =========================================================================
 * SIM SEKOLAH PRO — MASTER TATIB & DISIPLIN POSITIF SISWA (tatib-data.js)
 * Sumber resmi: PDF "TATA TERTIB DISIPLIN POSITIF SISWA + KONSEKUENSI +
 * SURAT PERNYATAAN" (Kategori A: A1-A13, Kategori B: B1-B12, Tabel
 * Konsekuensi 10..>=90, & Template Surat Pernyataan 4 Penandatangan).
 * ========================================================================= */
(function (global) {
  "use strict";

  var DEFAULT_DISIPLIN_A = [
    { code: "A1", category: "Kategori A (Berat)", label: "Selalu berkelakuan baik (tidak berurusan dengan hukum/pihak berwajib)", violationLabel: "Berurusan dengan hukum / pihak berwajib", points: 90, type: "PELANGGARAN" },
    { code: "A2", category: "Kategori A (Berat)", label: "Menjaga pergaulan sehat sesuai norma kesusilaan, pergaulan bebas dan tindak asusila", violationLabel: "Melanggar norma kesusilaan / pergaulan bebas / tindak asusila", points: 80, type: "PELANGGARAN" },
    { code: "A3", category: "Kategori A (Berat)", label: "Menghindari kekerasan fisik dan psikis terhadap guru, tenaga kependidikan dan sesama teman", violationLabel: "Melakukan kekerasan fisik atau psikis di lingkungan sekolah", points: 30, type: "PELANGGARAN" },
    { code: "A4", category: "Kategori A (Berat)", label: "Bertanggung jawab mewujudkan lingkungan sekolah sehat bebas asap rokok dan narkoba", violationLabel: "Membawa/menggunakan rokok, vapor, atau narkoba di sekolah", points: 30, type: "PELANGGARAN" },
    { code: "A5", category: "Kategori A (Berat)", label: "Tetap berada di lingkungan sekolah selama KBM berlangsung", violationLabel: "Meninggalkan lingkungan sekolah saat KBM berlangsung tanpa izin", points: 25, type: "PELANGGARAN" },
    { code: "A6", category: "Kategori A (Berat)", label: "Membawa barang atau sarpras sesuai dengan ketentuan sekolah", violationLabel: "Membawa barang terlarang / tidak sesuai ketentuan sekolah", points: 25, type: "PELANGGARAN" },
    { code: "A7", category: "Kategori A (Berat)", label: "Menjaga nama baik sekolah dan bijak bermedia sosial", violationLabel: "Mencemarkan nama baik sekolah / tidak bijak bermedia sosial", points: 20, type: "PELANGGARAN" },
    { code: "A8", category: "Kategori A (Berat)", label: "Bertanggung jawab menjaga dan merawat sarana prasarana sekolah", violationLabel: "Merusak atau lalai merawat sarana prasarana sekolah", points: 20, type: "PELANGGARAN" },
    { code: "A9", category: "Kategori A (Berat)", label: "Menghindari pemalsuan tanda tangan wali kelas, guru, kepala sekolah dan orang tua", violationLabel: "Memalsukan tanda tangan guru/kepsek/wali kelas/orang tua", points: 20, type: "PELANGGARAN" },
    { code: "A10", category: "Kategori A (Berat)", label: "Selalu bersikap sopan, menjaga lisan kepada orang tua, guru, tenaga kependidikan dan teman", violationLabel: "Bersikap tidak sopan / berkata kasar kepada warga sekolah", points: 15, type: "PELANGGARAN" },
    { code: "A11", category: "Kategori A (Berat)", label: "Berperilaku kooperatif, bertanggung jawab, berkata jujur dan mengingatkan dalam kebaikan", violationLabel: "Tidak kooperatif / tidak jujur / melanggar tanggung jawab", points: 15, type: "PELANGGARAN" },
    { code: "A12", category: "Kategori A (Berat)", label: "Selalu menjaga lingkungan sekolah sehat, bersih, hijau dan indah", violationLabel: "Membuang sampah sembarangan / merusak kebersihan lingkungan", points: 10, type: "PELANGGARAN" },
    { code: "A13", category: "Kategori A (Berat)", label: "Menjaga keamanan sekolah dan menghindari perbuatan mencuri, berjudi, dan sejenisnya", violationLabel: "Mengganggu keamanan sekolah (mencuri/berjudi/sejenisnya)", points: 10, type: "PELANGGARAN" }
  ];

  var DEFAULT_DISIPLIN_B = [
    { code: "B1", category: "Kategori B (Kedisiplinan)", label: "Memberi surat keterangan apabila tidak hadir (sakit 2 hari, izin 1 hari) bertanda tangan ortu & nomor telepon", violationLabel: "Tidak hadir tanpa surat keterangan orang tua / alpha", points: 10, type: "PELANGGARAN" },
    { code: "B2", category: "Kategori B (Kedisiplinan)", label: "Wajib memakai rompi apabila meninggalkan kelas", violationLabel: "Meninggalkan kelas tanpa memakai rompi izin", points: 10, type: "PELANGGARAN" },
    { code: "B3", category: "Kategori B (Kedisiplinan)", label: "Bertanggung jawab melaksanakan tugas dari sekolah (akademik maupun non akademik)", violationLabel: "Tidak melaksanakan tugas sekolah (akademik/non akademik)", points: 10, type: "PELANGGARAN" },
    { code: "B4", category: "Kategori B (Kedisiplinan)", label: "Menggunakan sarana sekolah sesuai dengan fungsinya", violationLabel: "Menyalahgunakan sarana sekolah tidak sesuai fungsinya", points: 10, type: "PELANGGARAN" },
    { code: "B5", category: "Kategori B (Kedisiplinan)", label: "Mengikuti upacara bendera, upacara PHBN/PHBI atau acara resmi sekolah dengan penuh tanggung jawab", violationLabel: "Tidak mengikuti upacara / acara resmi sekolah dengan tertib", points: 10, type: "PELANGGARAN" },
    { code: "B6", category: "Kategori B (Kedisiplinan)", label: "Mengikuti kegiatan ekstrakurikuler sesuai jadwal bagi peserta terdaftar", violationLabel: "Tidak mengikuti jadwal ekstrakurikuler tanpa keterangan", points: 5, type: "PELANGGARAN" },
    { code: "B7", category: "Kategori B (Kedisiplinan)", label: "Mewujudkan lingkungan sekolah bebas kendaraan bermotor (kecuali PTK)", violationLabel: "Membawa kendaraan bermotor ke lingkungan sekolah", points: 5, type: "PELANGGARAN" },
    { code: "B8", category: "Kategori B (Kedisiplinan)", label: "Membawa buku dan peralatan sekolah sesuai dengan jadwal", violationLabel: "Tidak membawa buku / peralatan sekolah sesuai jadwal", points: 5, type: "PELANGGARAN" },
    { code: "B9", category: "Kategori B (Kedisiplinan)", label: "Memakai seragam dan atribut sesuai ketentuan sekolah", violationLabel: "Seragam / atribut sekolah tidak lengkap atau tidak sesuai", points: 5, type: "PELANGGARAN" },
    { code: "B10", category: "Kategori B (Kedisiplinan)", label: "Putra: model rambut sesuai aturan (cepak ukuran 2, 3, 4 atau 3, 4, 5)", violationLabel: "Potongan rambut putra tidak sesuai ketentuan (cepak 2-5)", points: 5, type: "PELANGGARAN" },
    { code: "B11", category: "Kategori B (Kedisiplinan)", label: "Putri: penampilan tidak berlebihan, tanpa kosmetik, rambut tidak diwarnai", violationLabel: "Penampilan putri berlebihan / bermake-up / rambut diwarnai", points: 5, type: "PELANGGARAN" },
    { code: "B12", category: "Kategori B (Kedisiplinan)", label: "Berkuku pendek, bersih dan tanpa cat", violationLabel: "Kuku panjang / kotor / bercat", points: 5, type: "PELANGGARAN" }
  ];

  var DEFAULT_PRESTASI_ITEMS = [
    { code: "P1", category: "Prestasi Akademik", label: "Juara lomba akademik tingkat sekolah", violationLabel: "Juara lomba akademik tingkat sekolah", points: 10, type: "PRESTASI" },
    { code: "P2", category: "Prestasi Akademik", label: "Juara lomba akademik tingkat Kecamatan / Kabupaten / Kota", violationLabel: "Juara lomba akademik tingkat Kec/Kab/Kota", points: 25, type: "PRESTASI" },
    { code: "P3", category: "Prestasi Akademik", label: "Juara lomba akademik tingkat Provinsi", violationLabel: "Juara lomba akademik tingkat Provinsi", points: 40, type: "PRESTASI" },
    { code: "P4", category: "Prestasi Akademik", label: "Juara lomba akademik tingkat Nasional", violationLabel: "Juara lomba akademik tingkat Nasional", points: 60, type: "PRESTASI" },
    { code: "P5", category: "Prestasi Non-Akademik", label: "Juara olahraga / seni / pramuka (Sekolah–Kabupaten)", violationLabel: "Juara non-akademik (olahraga/seni/pramuka)", points: 20, type: "PRESTASI" },
    { code: "P6", category: "Prestasi Karakter", label: "Pengurus aktif OSIS / Literasi / Petugas Upacara teladan", violationLabel: "Aktif pengurus OSIS / Literasi / Petugas Upacara", points: 10, type: "PRESTASI" },
    { code: "P7", category: "Prestasi Karakter", label: "Kejujuran, ketertiban & aksi sosial teladan", violationLabel: "Sikap jujur / aksi sosial teladan", points: 15, type: "PRESTASI" }
  ];

  var KONSEKUENSI_TABLE = [
    { no: 1, min: 10, max: 19, label: "Teguran", pelaksana: "Wali Kelas & TATIB", needPernyataan: false, needPerjanjian: false, undanganKe: 0, tone: "warn" },
    { no: 2, min: 20, max: 24, label: "Peringatan 1", pelaksana: "TATIB & Wali Kelas", needPernyataan: false, needPerjanjian: false, undanganKe: 0, tone: "warn" },
    { no: 3, min: 25, max: 29, label: "Peringatan 2", pelaksana: "TATIB & Wali Kelas", needPernyataan: false, needPerjanjian: false, undanganKe: 0, tone: "warn" },
    { no: 4, min: 30, max: 49, label: "Undangan Ortu ke-1 (Pembinaan + Surat Pernyataan)", pelaksana: "TATIB & Wali Kelas", needPernyataan: true, needPerjanjian: false, undanganKe: 1, tone: "danger" },
    { no: 5, min: 50, max: 74, label: "Undangan Ortu ke-2 (Pembinaan + Surat Pernyataan)", pelaksana: "TATIB & Wali Kelas", needPernyataan: true, needPerjanjian: false, undanganKe: 2, tone: "danger" },
    { no: 6, min: 75, max: 84, label: "Undangan Ortu ke-3 (Pembinaan + Surat Pernyataan)", pelaksana: "TATIB & Wali Kelas", needPernyataan: true, needPerjanjian: false, undanganKe: 3, tone: "danger" },
    { no: 7, min: 85, max: 89, label: "Undangan Ortu ke-4 (Pembinaan + Surat Perjanjian)", pelaksana: "Wali Kelas, Waka Kesiswaan & TATIB", needPernyataan: true, needPerjanjian: true, undanganKe: 4, tone: "danger" },
    { no: 8, min: 90, max: 9999, label: "Undangan Ortu ke-5 (Pembinaan + Surat Perjanjian)", pelaksana: "Wali Kelas, Waka Kesiswaan & TATIB", needPernyataan: true, needPerjanjian: true, undanganKe: 5, tone: "danger" }
  ];

  var SPECIAL_RULES = [
    { no: 9, kategori: "Kerusakan properti, sarana dan prasarana", konsekuensi: "Mengganti yang sesuai dirusakkan", pelaksana: "Walas & Orang tua" },
    { no: 10, kategori: "Barang tidak sesuai ketentuan sekolah", konsekuensi: "HP, CD Porno, Senjata Tajam, petasan, Vapor, Rokok, dan alat make up diamankan sekolah (HP 2 minggu; selain itu dimusnahkan)", pelaksana: "Petugas TATIB & Sekolah" }
  ];

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getKonsekuensiForPoints(negPts) {
    var n = Number(negPts || 0);
    for (var i = KONSEKUENSI_TABLE.length - 1; i >= 0; i--) {
      if (n >= KONSEKUENSI_TABLE[i].min) return KONSEKUENSI_TABLE[i];
    }
    return { no: 0, min: 0, max: 9, label: "Baik / Aman", pelaksana: "-", needPernyataan: false, needPerjanjian: false, undanganKe: 0, tone: "ok" };
  }

  function getCatalog(customItems) {
    var customs = Array.isArray(customItems) ? customItems : [];
    var all = DEFAULT_DISIPLIN_A.concat(DEFAULT_DISIPLIN_B, DEFAULT_PRESTASI_ITEMS, customs.map(function (c, i) {
      return {
        id: c.id || ("cust_" + i),
        code: String(c.code || ("K" + (i + 1))).trim(),
        category: String(c.category || (c.type === "PRESTASI" ? "Prestasi Kustom Sekolah" : "Pelanggaran Kustom Sekolah")).trim(),
        label: String(c.label || c.violationLabel || "-").trim(),
        violationLabel: String(c.violationLabel || c.label || "-").trim(),
        points: Math.max(1, Number(c.points) || 5),
        type: c.type === "PRESTASI" ? "PRESTASI" : "PELANGGARAN",
        isCustom: true
      };
    }));
    return all;
  }

  function filterRecordsByPeriod(records, mode, refValue) {
    var arr = Array.isArray(records) ? records : [];
    if (mode === "harian") {
      var day = String(refValue || "").slice(0, 10);
      return arr.filter(function (p) { return String(p.date || "").slice(0, 10) === day; });
    }
    if (mode === "bulanan") {
      var ym = String(refValue || "").slice(0, 7);
      return arr.filter(function (p) { return String(p.date || "").slice(0, 7) === ym; });
    }
    return arr.slice();
  }

  function computeAnalytics(records, students, mode, refValue) {
    var scoped = filterRecordsByPeriod(records, mode, refValue);
    var classMap = {};
    var catMap = {};
    var trendMap = {};
    var totalCases = 0, totalNeg = 0, totalPos = 0, posCases = 0;

    (Array.isArray(students) ? students : []).forEach(function (st) {
      var cn = String((st && st.className) || "").trim();
      if (cn && !classMap[cn]) classMap[cn] = { className: cn, cases: 0, points: 0, posPoints: 0 };
    });

    scoped.forEach(function (p) {
      var cn = String(p.className || "-").trim() || "-";
      if (!classMap[cn]) classMap[cn] = { className: cn, cases: 0, points: 0, posPoints: 0 };
      var pts = Number(p.points || 0);
      if (p.type === "PRESTASI") {
        classMap[cn].posPoints += pts;
        totalPos += pts;
        posCases += 1;
        return;
      }
      classMap[cn].cases += 1;
      classMap[cn].points += pts;
      totalCases += 1;
      totalNeg += pts;

      var cat = String(p.category || "Lainnya").trim() || "Lainnya";
      if (!catMap[cat]) catMap[cat] = { label: cat, cases: 0, points: 0 };
      catMap[cat].cases += 1;
      catMap[cat].points += pts;

      var dStr = String(p.date || "").slice(0, 10);
      var tKey = mode === "semester" ? dStr.slice(0, 7) : dStr;
      if (tKey) {
        if (!trendMap[tKey]) trendMap[tKey] = { key: tKey, cases: 0, points: 0 };
        trendMap[tKey].cases += 1;
        trendMap[tKey].points += pts;
      }
    });

    var classes = Object.keys(classMap).sort(function (a, b) {
      return a.localeCompare(b, "id", { numeric: true });
    }).map(function (k) { return classMap[k]; });

    var activeClasses = classes.filter(function (c) { return c.cases > 0; });
    var focusClass = activeClasses.slice().sort(function (a, b) { return b.points - a.points || b.cases - a.cases; })[0] || null;
    var bestClass = classes.slice().sort(function (a, b) { return a.points - b.points || b.posPoints - a.posPoints; })[0] || null;

    var categories = Object.keys(catMap).map(function (k) { return catMap[k]; }).sort(function (a, b) { return b.points - a.points || b.cases - a.cases; });
    var trend = Object.keys(trendMap).sort().map(function (k) { return trendMap[k]; });

    return {
      scoped: scoped,
      classes: classes,
      categories: categories,
      trend: trend,
      totalCases: totalCases,
      posCases: posCases,
      totalNeg: totalNeg,
      totalPos: totalPos,
      focusClass: focusClass,
      bestClass: bestClass
    };
  }

  function buildClassBarChartSvg(classes) {
    var rows = (Array.isArray(classes) ? classes : []).slice(0, 16);
    if (!rows.length) {
      return '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.82rem;">Belum ada data kelas untuk grafik.</div>';
    }
    var W = Math.max(420, rows.length * 44 + 40);
    var H = 195;
    var maxPts = Math.max(10, rows.reduce(function (m, r) { return Math.max(m, r.points); }, 0));
    var baseLine = 152;
    var chartH = 114;
    var barW = Math.min(28, Math.max(16, Math.floor((W - 44) / rows.length) - 10));
    var gap = (W - 40) / rows.length;

    var bars = rows.map(function (r, idx) {
      var bh = r.points > 0 ? Math.max(8, Math.round((r.points / maxPts) * chartH)) : 3;
      var x = 22 + idx * gap + (gap - barW) / 2;
      var y = baseLine - bh;
      var fill = r.points >= 50 ? "#dc2626" : (r.points >= 20 ? "#d97706" : (r.points > 0 ? "#0d9488" : "rgba(148,163,184,0.35)"));
      return '<g>' +
        '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW + '" height="' + bh + '" rx="5" fill="' + fill + '">' +
        '<title>' + esc(r.className) + ': ' + r.cases + ' kasus, -' + r.points + ' poin</title></rect>' +
        (r.points > 0 ? '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + Math.max(12, y - 4).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor">-' + r.points + '</text>' : '') +
        '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (baseLine + 14) + '" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.82">' + esc(r.className.replace(/^KELAS\s+/i, "")) + '</text>' +
        (r.cases > 0 ? '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (baseLine + 26) + '" text-anchor="middle" font-size="8" fill="currentColor" opacity="0.62">' + r.cases + ' kss</text>' : '') +
        '</g>';
    }).join("");

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;max-height:210px;display:block;color:var(--text);">' +
      '<line x1="16" y1="' + baseLine + '" x2="' + (W - 14) + '" y2="' + baseLine + '" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>' +
      bars + '</svg>';
  }

  function buildCategoryDonutSvg(categories) {
    var cats = (Array.isArray(categories) ? categories : []).slice(0, 6);
    var total = cats.reduce(function (s, c) { return s + c.points; }, 0);
    if (!total) {
      return '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.82rem;">Belum ada pelanggaran pada periode ini.</div>';
    }
    var colors = ["#dc2626", "#f59e0b", "#0d9488", "#2563eb", "#7c3aed", "#ec4899"];
    var r = 46, cx = 62, cy = 62, circ = 2 * Math.PI * r, offset = 0;
    var slices = cats.map(function (c, i) {
      var len = (c.points / total) * circ;
      var seg = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + colors[i % colors.length] + '" stroke-width="18" stroke-dasharray="' + len.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
      offset += len;
      return seg;
    }).join("");
    var legend = cats.map(function (c, i) {
      var pct = Math.round((c.points / total) * 100);
      return '<div style="display:flex;align-items:center;gap:6px;font-size:0.75rem;margin-bottom:4px;">' +
        '<span style="width:9px;height:9px;border-radius:3px;flex-shrink:0;background:' + colors[i % colors.length] + ';"></span>' +
        '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(c.label) + '</span>' +
        '<strong>' + pct + '%</strong> <small style="color:var(--text-muted);">(-' + c.points + ')</small></div>';
    }).join("");
    return '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">' +
      '<svg viewBox="0 0 124 124" style="width:118px;height:118px;flex-shrink:0;">' + slices +
      '<text x="62" y="59" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">-' + total + '</text>' +
      '<text x="62" y="73" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.65">TOTAL POIN</text></svg>' +
      '<div style="flex:1;min-width:160px;">' + legend + '</div></div>';
  }

  function formatLongDateId(iso) {
    var months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    var days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    var s = String(iso || "").slice(0, 10);
    var p = s.split("-");
    if (p.length !== 3) return { day: "-", date: s || "-" };
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return { day: days[d.getDay()] || "-", date: Number(p[2]) + " " + (months[Number(p[1]) - 1] || p[1]) + " " + p[0] };
  }

  function buildSuratPernyataanHtml(opts) {
    opts = opts || {};
    var stu = opts.student || {};
    var rec = opts.record || {};
    var school = opts.school || {};
    var tCfg = opts.tatibConfig || {};
    var isBlank = Boolean(opts.blankMode);
    var incIso = isBlank ? "" : String(opts.incidentDateIso !== undefined ? opts.incidentDateIso : (rec.date || opts.dateIso || "")).trim();
    var signIso = isBlank ? "" : String(opts.signDateIso !== undefined ? opts.signDateIso : (opts.dateIso || rec.date || "")).trim();
    var incObj = incIso ? formatLongDateId(incIso) : { day: "", date: "" };
    var signObj = signIso ? formatLongDateId(signIso) : { day: "", date: "" };
    var cityRaw = opts.signPlace !== undefined ? String(opts.signPlace).trim() : (school.schoolCity || school.city || "Mojokerto");
    var city = cityRaw || "Mojokerto";
    var sigDateDisplay = signObj.date ? (city + ", " + signObj.date) : (city + ", ....................");
    var stuName = isBlank ? "" : String(opts.studentName !== undefined ? opts.studentName : (stu.name || rec.studentName || "")).trim();
    var stuClass = isBlank ? "" : String(opts.className !== undefined ? opts.className : (stu.className || rec.className || "")).trim();
    var stuAddr = isBlank ? "" : String(opts.address !== undefined ? opts.address : (stu.address || "")).trim();
    var stmtTxt = isBlank ? "" : String(opts.statementText !== undefined ? opts.statementText : (rec.desc || "")).trim();
    var codeTxt = isBlank ? "" : String(opts.code !== undefined ? opts.code : (rec.code || "")).trim();
    var kInfo = getKonsekuensiForPoints(opts.totalNeg || rec.points || 0);
    var defaultKons = (!isBlank && kInfo.label !== "Baik / Aman") ? kInfo.label : "";
    var konsekuensiTxt = isBlank ? "" : String(opts.konsekuensiText !== undefined ? opts.konsekuensiText : defaultKons).trim();
    var parentName = isBlank ? "" : String(opts.parentName || "").trim();
    var waliName = isBlank ? "" : String(opts.homeroomName || "").trim();
    var coordName = isBlank ? "" : String(opts.coordinatorName !== undefined ? opts.coordinatorName : (tCfg.coordinatorName || school.teacherName || "")).trim();
    var coordNip = isBlank ? "" : String(opts.coordinatorNip !== undefined ? opts.coordinatorNip : (tCfg.coordinatorNip || school.teacherNip || "")).trim();
    var dottedRow = '<div style="height:22px;border-bottom:1.2px dotted #334155;"></div>';

    return '<div style="font-family:\'Times New Roman\',Times,serif;font-size:11pt;line-height:1.62;color:#0f172a;">' +
      '<h3 style="text-align:center;text-decoration:underline;margin:6px 0 18px;letter-spacing:.04em;font-size:13pt;">SURAT PERNYATAAN</h3>' +
      '<p style="margin:0 0 8px;">Saya yang bertanda tangan di bawah ini :</p>' +
      '<table style="width:100%;border:0;border-collapse:collapse;margin:0 0 12px;font-size:11pt;">' +
      '<tr><td style="border:0;width:140px;padding:3px 0;">Nama</td><td style="border:0;width:14px;padding:3px 0;">:</td><td style="border:0;border-bottom:1.2px dotted #334155;padding:3px 0;">' + (stuName ? '<strong>' + esc(stuName) + '</strong>' : '&nbsp;') + '</td></tr>' +
      '<tr><td style="border:0;padding:3px 0;">Kelas</td><td style="border:0;padding:3px 0;">:</td><td style="border:0;border-bottom:1.2px dotted #334155;padding:3px 0;">' + (stuClass ? esc(stuClass) : '&nbsp;') + '</td></tr>' +
      '<tr><td style="border:0;padding:3px 0;">Alamat Rumah</td><td style="border:0;padding:3px 0;">:</td><td style="border:0;border-bottom:1.2px dotted #334155;padding:3px 0;">' + (stuAddr ? esc(stuAddr) : '&nbsp;') + '</td></tr>' +
      '</table>' +
      '<p style="margin:8px 0 4px;">Menyatakan bahwa saya telah melakukan :</p>' +
      (stmtTxt
        ? '<div style="min-height:48px;border-bottom:1.2px dotted #334155;padding:4px 0;margin-bottom:8px;white-space:pre-line;">' + esc(stmtTxt) + '</div>'
        : '<div style="margin-bottom:8px;">' + dottedRow + dottedRow + dottedRow + '</div>') +
      '<p style="margin:6px 0;">(Tidak sesuai disiplin positif kode : <strong>' + esc(codeTxt || "....................") + '</strong>)</p>' +
      '<p style="margin:6px 0;">Pada hari : ' + (incObj.day ? '<strong>' + esc(incObj.day) + '</strong>' : '........................................') +
      ' &nbsp;&nbsp;&nbsp; Tanggal : ' + (incObj.date ? '<strong>' + esc(incObj.date) + '</strong>' : '........................................') + '</p>' +
      '<p style="margin:8px 0 4px;">Dan saya tidak akan mengulangi perbuatan saya.</p>' +
      '<p style="margin:6px 0 4px;">Apabila saya mengulanginya, maka saya bersedia menerima konsekuensi berupa :</p>' +
      (konsekuensiTxt
        ? '<div style="min-height:42px;border-bottom:1.2px dotted #334155;padding:4px 0;margin-bottom:12px;white-space:pre-line;">' + esc(konsekuensiTxt) + '</div>'
        : '<div style="margin-bottom:12px;">' + dottedRow + dottedRow + '</div>') +
      '<p style="text-align:justify;margin:10px 0 24px;">Demikian pernyataan ini saya buat dengan sebenarnya dan apabila saya melakukan pelanggaran disiplin positif lagi maka saya siap menerima konsekuensi sebagaimana yang telah saya tulis diatas.</p>' +
      '<table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed;font-size:10.5pt;page-break-inside:avoid;">' +
      '<tr><td style="border:0;width:54%;padding:0 12px 26px 0;vertical-align:top;">&nbsp;<br>Mengetahui<br>Orangtua Siswa<div style="height:56px;"></div>' + (parentName ? '<strong><u>' + esc(parentName) + '</u></strong>' : '........................................') + '</td>' +
      '<td style="border:0;width:46%;padding:0 0 26px 12px;vertical-align:top;"><span class="sim-sig-date" data-city="' + esc(city + ', ') + '">' + esc(sigDateDisplay) + '</span><br>Hormat saya<br>&nbsp;<div style="height:56px;"></div>' + (stuName ? '<strong><u>' + esc(stuName) + '</u></strong>' : '........................................') + '</td></tr>' +
      '<tr><td style="border:0;padding:0 12px 0 0;vertical-align:top;">Wali Kelas<div style="height:56px;"></div>' + (waliName ? '<strong><u>' + esc(waliName) + '</u></strong>' : '........................................') + '</td>' +
      '<td style="border:0;padding:0 0 0 12px;vertical-align:top;">Koordinator TATIB / Guru BK<div style="height:56px;"></div>' + (coordName ? '<strong><u>' + esc(coordName) + '</u></strong>' + (coordNip ? '<br>NIP. ' + esc(coordNip) : '') : '........................................') + '</td></tr>' +
      '</table></div>';
  }

  function buildLaporanAkhirTatibHtml(opts) {
    opts = opts || {};
    var school = opts.school || {};
    var tCfg = opts.tatibConfig || {};
    var an = opts.analytics || { scoped: [], classes: [], categories: [], totalCases: 0, totalNeg: 0, totalPos: 0 };
    var pLabel = opts.periodLabel || "Semester Aktif";
    var threshRows = Array.isArray(opts.thresholds) ? opts.thresholds : [];
    var city = school.schoolCity || school.city || "Mojokerto";
    var dObj = formatLongDateId(opts.dateIso || "");
    var pName = school.principalName || "................................";
    var pNip = school.principalNip || "-";
    var cName = tCfg.coordinatorName || school.teacherName || "................................";
    var cNip = tCfg.coordinatorNip || school.teacherNip || "-";

    return '<div style="font-family:\'Times New Roman\',Times,serif;color:#0f172a;font-size:10pt;">' +
      '<h3 style="text-align:center;margin:4px 0 2px;font-size:12.5pt;text-transform:uppercase;">LAPORAN AKHIR TATA TERTIB &amp; DISIPLIN POSITIF SISWA</h3>' +
      '<div style="text-align:center;font-size:9.5pt;margin-bottom:12px;">Periode: <strong>' + esc(pLabel) + '</strong> • ' + esc(school.schoolName || "Satuan Pendidikan") + '</div>' +
      '<table class="rpt" style="margin-bottom:10px;"><thead><tr><th>Total Kasus Pelanggaran</th><th>Total Poin (-)</th><th>Total Poin Prestasi (+)</th><th>Kelas Perlu Pembinaan</th></tr></thead><tbody><tr>' +
      '<td style="text-align:center;"><strong>' + an.totalCases + '</strong></td>' +
      '<td style="text-align:center;"><strong>-' + an.totalNeg + '</strong></td>' +
      '<td style="text-align:center;"><strong>+' + an.totalPos + '</strong></td>' +
      '<td style="text-align:center;"><strong>' + (an.focusClass ? esc(an.focusClass.className + " (-" + an.focusClass.points + ")") : "-") + '</strong></td>' +
      '</tr></tbody></table>' +
      '<h4 style="margin:10px 0 4px;font-size:10.5pt;">I. Rekapitulasi Pelanggaran &amp; Prestasi per Kelas</h4>' +
      '<table class="rpt"><thead><tr><th>No</th><th>Kelas</th><th>Kasus (-)</th><th>Total Poin (-)</th><th>Poin Prestasi (+)</th><th>Status Pembinaan</th></tr></thead><tbody>' +
      (an.classes.length ? an.classes.map(function (c, i) {
        var stLbl = c.points >= 50 ? "Prioritas Pembinaan" : (c.points >= 20 ? "Perlu Perhatian" : "Tertib / Aman");
        return '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(c.className) + '</strong></td><td style="text-align:center;">' + c.cases + '</td><td style="text-align:center;">-' + c.points + '</td><td style="text-align:center;">+' + c.posPoints + '</td><td>' + stLbl + '</td></tr>';
      }).join("") : '<tr><td colspan="6" style="text-align:center;">Belum ada catatan pada periode ini.</td></tr>') +
      '</tbody></table>' +
      '<h4 style="margin:10px 0 4px;font-size:10.5pt;">II. Daftar Siswa pada Ambang Konsekuensi / Pembinaan</h4>' +
      '<table class="rpt"><thead><tr><th>No</th><th>Nama Siswa</th><th>Kelas</th><th>Poin (+)</th><th>Poin (-)</th><th>Konsekuensi Resmi</th></tr></thead><tbody>' +
      (threshRows.length ? threshRows.map(function (r, i) {
        var ki = getKonsekuensiForPoints(r.neg);
        return '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(r.name) + '</strong></td><td>' + esc(r.cls) + '</td><td style="text-align:center;">+' + r.pos + '</td><td style="text-align:center;">-' + r.neg + '</td><td>' + esc(ki.label) + '</td></tr>';
      }).join("") : '<tr><td colspan="6" style="text-align:center;">Tidak ada siswa mencapai ambang konsekuensi (&ge;10).</td></tr>') +
      '</tbody></table>' +
      '<h4 style="margin:10px 0 4px;font-size:10.5pt;">III. Rincian Catatan TATIB Periode Ini (' + an.scoped.length + ' entri)</h4>' +
      '<table class="rpt"><thead><tr><th>No</th><th>Tanggal</th><th>Siswa / Kelas</th><th>Kode</th><th>Jenis / Poin</th><th>Keterangan</th></tr></thead><tbody>' +
      (an.scoped.length ? an.scoped.map(function (p, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.date || "-") + '</td><td>' + esc(p.studentName) + ' (' + esc(p.className) + ')</td><td>' + esc(p.code || "-") + '</td><td style="text-align:center;">' + (p.type === "PRESTASI" ? "+" : "-") + p.points + '</td><td>' + esc(p.desc || p.category || "-") + '</td></tr>';
      }).join("") : '<tr><td colspan="6" style="text-align:center;">Belum ada rincian catatan.</td></tr>') +
      '</tbody></table>' +
      '<table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed;margin-top:24px;font-size:10.5pt;page-break-inside:avoid;">' +
      '<colgroup><col style="width:30mm"><col><col></colgroup>' +
      '<tr><td style="width:30mm;border:0;padding:0;">&nbsp;</td>' +
      '<td style="border:0;padding:0 12px 0 0;vertical-align:top;">Mengetahui,<br>Kepala ' + esc(school.schoolName || "Sekolah") + '<div style="height:58px;"></div><strong><u>' + esc(pName) + '</u></strong><br>NIP. ' + esc(pNip) + '</td>' +
      '<td style="border:0;padding:0;vertical-align:top;"><span class="sim-sig-date" data-city="' + esc(city + ', ') + '">' + esc(city + ', ' + dObj.date) + '</span><br>Koordinator TATIB,<div style="height:58px;"></div><strong><u>' + esc(cName) + '</u></strong><br>NIP. ' + esc(cNip) + '</td></tr></table></div>';
  }

  global.SimTatibData = {
    DEFAULT_DISIPLIN_A: DEFAULT_DISIPLIN_A,
    DEFAULT_DISIPLIN_B: DEFAULT_DISIPLIN_B,
    DEFAULT_PRESTASI_ITEMS: DEFAULT_PRESTASI_ITEMS,
    KONSEKUENSI_TABLE: KONSEKUENSI_TABLE,
    SPECIAL_RULES: SPECIAL_RULES,
    getKonsekuensiForPoints: getKonsekuensiForPoints,
    getCatalog: getCatalog,
    filterRecordsByPeriod: filterRecordsByPeriod,
    computeAnalytics: computeAnalytics,
    buildClassBarChartSvg: buildClassBarChartSvg,
    buildCategoryDonutSvg: buildCategoryDonutSvg,
    buildSuratPernyataanHtml: buildSuratPernyataanHtml,
    buildLaporanAkhirTatibHtml: buildLaporanAkhirTatibHtml
  };
})(window);
