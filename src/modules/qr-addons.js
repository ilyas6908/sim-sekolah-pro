/* ============================================================================
 * SIM Sekolah Pro — QR Addons (v3.51.0)
 * 1. Unduh QR PNG HD (600x680 px, quiet zone 4 modul sejati ISO/IEC 18004)
 * 2. Kirim / Bagikan QR & Cek Keaslian lewat WhatsApp (+628...)
 * 3. Deteksi Nama Kembar dalam 1 Kelas (keamanan QR Siswa "Nama | Kelas")
 * 4. Rekap Presensi QR Guru/GTK (Datang / Pulang) + Ekspor CSV
 * ============================================================================ */
(function (global) {
  "use strict";

  function S() { return global.SimStore; }
  function esc(v) {
    if (S() && typeof S().esc === "function") return S().esc(v);
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(title, msg, tag) {
    if (global.SimUI && typeof global.SimUI.toast === "function") {
      global.SimUI.toast(title, msg, tag || "QR");
    }
  }
  function safeSlug(s) {
    return String(s || "qr").replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "qr";
  }
  function normalizeWaDigits(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.indexOf("0") === 0) d = "62" + d.slice(1);
    else if (d.indexOf("8") === 0) d = "62" + d;
    return d.length >= 10 ? d : "";
  }
  function getAppBaseUrl() {
    try {
      if (typeof location !== "undefined" && /^https?:/i.test(location.protocol || "")) {
        return location.origin + String(location.pathname || "/").replace(/[^/]+$/, "");
      }
    } catch (e) {}
    return "https://sim-sekolah-pro.vercel.app/";
  }

  // -------------------------------------------------------------------------
  // 1. RENDER & UNDUH QR PNG HD (600x680 px)
  // -------------------------------------------------------------------------
  function renderQrPngDataUrl(payload, labelTop, labelSub, schoolLabel) {
    var txt = String(payload || "").trim();
    if (!txt || typeof global.qrcode !== "function") return "";
    var qr = global.qrcode(0, "M");
    qr.addData(txt);
    qr.make();
    var n = qr.getModuleCount();
    var W = 600;
    var H = 680;
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return "";

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Subtle border frame outside the QR quiet zone
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, W - 28, H - 28);

    // Header school label
    ctx.fillStyle = "#0d6e66";
    ctx.textAlign = "center";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.fillText(String(schoolLabel || "SIM SEKOLAH PRO").toUpperCase().slice(0, 38), W / 2, 54);

    // QR area with true >= 4-module quiet zone inside pure white square
    var totalMods = n + 8; // 4-module margin on each side
    var maxQrArea = 480;
    var cell = Math.max(4, Math.floor(maxQrArea / totalMods));
    var qrDrawSize = n * cell;
    var startX = Math.floor((W - qrDrawSize) / 2);
    var startY = 80 + Math.floor((maxQrArea - qrDrawSize) / 2);

    ctx.fillStyle = "#000000";
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(startX + c * cell, startY + r * cell, cell, cell);
        }
      }
    }

    // Bottom crisp labels
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 26px Arial, sans-serif";
    ctx.fillText(String(labelTop || txt).slice(0, 36), W / 2, 598);

    ctx.fillStyle = "#0d6e66";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.fillText(String(labelSub || "").slice(0, 44), W / 2, 632);

    ctx.fillStyle = "#64748b";
    ctx.font = "14px Arial, sans-serif";
    ctx.fillText("Isi QR: " + txt.slice(0, 56), W / 2, 656);

    try { return canvas.toDataURL("image/png"); } catch (e) { return ""; }
  }

  function downloadQrPngHd(opts) {
    opts = opts || {};
    var st = (S() && S().getState()) || {};
    var sch = (st.school && st.school.schoolName) || "SIM Sekolah Pro";
    var url = renderQrPngDataUrl(opts.payload, opts.labelTop, opts.labelSub, sch);
    if (!url) {
      toast("QR Gagal Dibuat", "Pustaka QR belum termuat. Muat ulang halaman lalu coba lagi.", "ERROR");
      return false;
    }
    var a = document.createElement("a");
    a.href = url;
    a.download = "QR_" + safeSlug(opts.filename || opts.labelTop || "kartu") + ".png";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.remove(); }, 100);
    toast("QR PNG HD Diunduh", "Ukuran 600×680 px siap disimpan di HP atau dicetak jernih.", "UNDUH");
    return true;
  }

  function ensureJsZip() {
    if (global.JSZip) return Promise.resolve(global.JSZip);
    if (typeof global.SELoadLibs === "function") {
      return global.SELoadLibs("jszip").then(function () { return global.JSZip; });
    }
    return Promise.reject(new Error("Pustaka JSZip tidak tersedia"));
  }

  function downloadBulkQrZip(items, zipLabel) {
    var list = Array.isArray(items) ? items : [];
    if (!list.length) {
      toast("Data Kosong", "Tidak ada data yang dapat diunduh sebagai ZIP QR.", "INFO");
      return Promise.resolve(false);
    }
    var st = (S() && S().getState()) || {};
    var sch = (st.school && st.school.schoolName) || "SIM Sekolah Pro";
    toast("Menyiapkan ZIP QR...", "Merender " + list.length + " kartu QR PNG HD (600×680 px)...", "PROSES");
    return ensureJsZip().then(function (JSZip) {
      var zip = new JSZip();
      var okCnt = 0;
      list.forEach(function (it, idx) {
        var dataUrl = renderQrPngDataUrl(it.payload, it.labelTop, it.labelSub, sch);
        if (!dataUrl) return;
        var b64 = dataUrl.split(",")[1];
        if (!b64) return;
        var fname = String(idx + 1).padStart(2, "0") + "_" + safeSlug(it.filename || it.labelTop || ("qr_" + idx)) + ".png";
        zip.file(fname, b64, { base64: true });
        okCnt++;
      });
      if (!okCnt) {
        toast("ZIP Gagal", "Tidak ada gambar QR yang berhasil dirender.", "ERROR");
        return false;
      }
      return zip.generateAsync({ type: "blob" }).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "QR_Massal_" + safeSlug(zipLabel || "sekolah") + ".zip";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          URL.revokeObjectURL(url);
          if (a.parentNode) a.remove();
        }, 1200);
        toast("ZIP QR Siap ✓", okCnt + " file PNG HD berhasil diunduh dalam 1 file ZIP.", "SUKSES");
        return true;
      });
    }).catch(function (err) {
      toast("ZIP Gagal", (err && err.message) || "Gagal memuat pustaka JSZip.", "ERROR");
      return false;
    });
  }

  function downloadClassStudentsQrZip(students, classLabel) {
    var list = Array.isArray(students) ? students : [];
    var items = list.map(function (stu) {
      var p = (S() && typeof S().buildStudentQrPayload === "function")
        ? S().buildStudentQrPayload(stu)
        : (String(stu.name || "-") + " | " + String(stu.className || "-"));
      return {
        payload: p,
        labelTop: stu.name || "-",
        labelSub: "Kelas: " + (stu.className || "-"),
        filename: (stu.className || "Kelas") + "_" + (stu.name || "Siswa")
      };
    });
    return downloadBulkQrZip(items, "Siswa_" + (classLabel || "Semua"));
  }

  function downloadStaffQrZip(staffList) {
    var list = Array.isArray(staffList) ? staffList : [];
    var items = list.map(function (g) {
      var p = (S() && typeof S().buildStaffQrPayload === "function")
        ? S().buildStaffQrPayload(g)
        : (String(g.name || "-") + " | " + String(g.nip || g.role || "GTK"));
      return {
        payload: p,
        labelTop: g.name || "-",
        labelSub: g.nip ? ("NIP: " + g.nip) : (g.role || "GTK"),
        filename: "GTK_" + (g.name || "Pegawai")
      };
    });
    return downloadBulkQrZip(items, "GTK_Pegawai");
  }

  // -------------------------------------------------------------------------
  // 2. KIRIM / BAGIKAN QR LEWAT WHATSAPP
  // -------------------------------------------------------------------------
  function buildQrWaShareUrl(opts) {
    opts = opts || {};
    var st = (S() && S().getState()) || {};
    var sch = (st.school && st.school.schoolName) || "Sekolah";
    var digits = normalizeWaDigits(opts.phone);
    var cekUrl = getAppBaseUrl() + "cek.html?data=" + encodeURIComponent(String(opts.payload || ""));
    var msg = "*KARTU QR " + String(opts.roleLabel || "RESMI").toUpperCase() + " — " + sch + "*\n" +
      "Nama: " + String(opts.labelTop || "-") + "\n" +
      (opts.labelSub ? (String(opts.labelSub) + "\n") : "") +
      "Isi QR: `" + String(opts.payload || "") + "`\n\n" +
      "Lihat / cek kartu QR Anda:\n" + cekUrl;
    return "https://wa.me/" + digits + "?text=" + encodeURIComponent(msg);
  }

  function shareQrViaWa(opts) {
    var url = buildQrWaShareUrl(opts);
    global.open(url, "_blank", "noopener,noreferrer");
  }

  // -------------------------------------------------------------------------
  // 3. DETEKSI NAMA KEMBAR DALAM SATU KELAS
  // -------------------------------------------------------------------------
  function findDuplicateStudentsInClass(students) {
    var list = Array.isArray(students) ? students : [];
    var buckets = {};
    list.forEach(function (stu) {
      if (!stu || !stu.name) return;
      var cls = String(stu.className || "-").trim().toUpperCase().replace(/\s+/g, " ");
      var nm = String(stu.name || "").trim().toLowerCase().replace(/\s+/g, " ");
      if (!nm) return;
      var key = cls + "||" + nm;
      if (!buckets[key]) buckets[key] = { className: String(stu.className || "-").trim(), name: String(stu.name || "").trim(), items: [] };
      buckets[key].items.push(stu);
    });
    var groups = [];
    var affectedCount = 0;
    Object.keys(buckets).forEach(function (k) {
      if (buckets[k].items.length > 1) {
        groups.push(buckets[k]);
        affectedCount += buckets[k].items.length;
      }
    });
    return { count: groups.length, affectedCount: affectedCount, groups: groups };
  }

  function openDuplicateNamesModal() {
    var st = (S() && S().getState()) || {};
    var dup = findDuplicateStudentsInClass(st.students || []);
    var old = document.getElementById("qrDupNamesModal");
    if (old) old.remove();
    var body = dup.count === 0
      ? '<div class="sub-card" style="border-color:#10b981;color:#059669;font-weight:700;">Aman ✓ Tidak ditemukan nama siswa kembar di dalam satu kelas yang sama. QR Code <code>Nama | Kelas</code> aman digunakan!</div>'
      : '<div class="sub-card" style="border-color:#f59e0b;margin-bottom:8px;">Ditemukan <strong>' + dup.count + ' nama kembar</strong> (' + dup.affectedCount + ' siswa) dalam kelas yang sama. Tambahkan inisial/nomor pembeda di Buku Induk agar scan QR <code>Nama | Kelas</code> selalu tepat sasaran.</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kelas</th><th>Nama Identik</th><th>Jumlah</th><th>Daftar NIS / NISN</th></tr></thead><tbody>' +
        dup.groups.map(function (g) {
          var nisTxt = g.items.map(function (x) { return (x.nis || "-") + (x.nisn ? "/" + x.nisn : ""); }).join(", ");
          return '<tr><td><strong>' + esc(g.className) + '</strong></td><td>' + esc(g.name) + '</td><td><span class="badge badge-warn">' + g.items.length + ' siswa</span></td><td><small>' + esc(nisTxt) + '</small></td></tr>';
        }).join("") + '</tbody></table></div>';
    var back = document.createElement("div");
    back.id = "qrDupNamesModal";
    back.className = "install-modal-backdrop is-open ux-modal-backdrop";
    back.setAttribute("role", "dialog");
    back.setAttribute("aria-modal", "true");
    back.innerHTML =
      '<div class="install-modal ux-modal-card">' +
      '<div class="install-modal-head"><div><h3 style="margin:0;">Cek Nama Kembar dalam 1 Kelas</h3><p style="margin:2px 0 0;font-size:0.78rem;color:var(--text-muted);">Validasi keunikan QR Code Siswa (<code>Nama Lengkap | Kelas</code>).</p></div><button type="button" class="wa-close-btn" data-qd-close="1">&times;</button></div>' +
      '<div class="ux-modal-body">' + body + '</div>' +
      '<div class="ux-modal-foot"><button type="button" class="btn-primary btn-sm" data-qd-close="1">Mengerti</button></div>' +
      '</div>';
    var close = function () { document.removeEventListener("keydown", onEsc); if (back.parentNode) back.remove(); };
    var onEsc = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onEsc);
    back.addEventListener("click", function (e) { if (e.target === back || e.target.closest("[data-qd-close]")) close(); });
    document.body.appendChild(back);
  }

  // -------------------------------------------------------------------------
  // 4. REKAP PRESENSI QR GURU / GTK (DATANG & PULANG)
  // -------------------------------------------------------------------------
  function hmToSec(tStr) {
    var m = String(tStr || "").match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return -1;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0);
  }

  function formatDurationMin(totalSec) {
    if (!totalSec || totalSec <= 0) return "-";
    var mins = Math.round(totalSec / 60);
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return h > 0 ? (h + " jam " + m + " mnt") : (m + " mnt");
  }

  function computeStaffMonthlyRows(monthYm) {
    var store = S();
    var st = (store && store.getState()) || {};
    var ym = /^\d{4}-\d{2}$/.test(String(monthYm || "")) ? monthYm : (store ? store.todayIso().slice(0, 7) : "2027-01");
    var staffList = Array.isArray(st.staff) ? st.staff : [];
    var monthLogs = (Array.isArray(st.staffAttendance) ? st.staffAttendance : []).filter(function (a) {
      return a && String(a.date || "").indexOf(ym) === 0;
    });
    var activeDaysSet = {};
    monthLogs.forEach(function (l) { if (l.date) activeDaysSet[l.date] = true; });
    var activeDaysCount = Object.keys(activeDaysSet).length;
    var activeDaysDenom = Math.max(1, activeDaysCount);
    var startHm = (st.school && st.school.schoolStartHm) || "07:00";
    var endHm = (st.school && st.school.schoolEndHm) || "14:00";
    var endFriHm = (st.school && st.school.schoolEndFriHm) || "11:30";
    var startSec = hmToSec(startHm);
    var endSec = hmToSec(endHm);
    var endFriSec = hmToSec(endFriHm);

    var rows = staffList.map(function (g, idx) {
      var mine = monthLogs.filter(function (l) { return l.staffId === g.id; });
      var hadir = mine.filter(function (l) { return l.checkInTime || l.status === "DL"; }).length;
      var lengkap = mine.filter(function (l) { return (l.checkInTime && l.checkOutTime) || l.status === "DL"; }).length;
      var izinSakit = mine.filter(function (l) { return l.status === "IZIN" || l.status === "SAKIT"; }).length;
      var dlCnt = mine.filter(function (l) { return l.status === "DL"; }).length;
      var telat = 0;
      var pulangCepat = 0;
      var totalSec = 0;
      mine.forEach(function (l) {
        if (l.status === "DL" || l.status === "IZIN" || l.status === "SAKIT") return;
        var s1 = hmToSec(l.checkInTime);
        var s2 = hmToSec(l.checkOutTime);
        var isFri = l.date && new Date(l.date + "T00:00:00").getDay() === 5;
        var acuanEnd = isFri ? endFriSec : endSec;
        if (s1 >= 0 && startSec >= 0 && s1 > startSec + 60) telat++;
        if (s2 >= 0 && acuanEnd >= 0 && s2 < acuanEnd) pulangCepat++;
        if (s1 >= 0 && s2 > s1) totalSec += (s2 - s1);
      });
      var pct = Math.min(100, Math.round((hadir / activeDaysDenom) * 100));
      return {
        no: idx + 1, name: g.name || "-", nip: g.nip || "-", role: g.role || "Guru",
        hadir: hadir, lengkap: lengkap, dl: dlCnt, izinSakit: izinSakit, telat: telat, pulangCepat: pulangCepat,
        totalMin: Math.round(totalSec / 60), durasiText: formatDurationMin(totalSec), pct: pct
      };
    });
    return { ym: ym, startHm: startHm, endHm: endHm, endFriHm: endFriHm, activeDaysCount: activeDaysCount, staffCount: staffList.length, rows: rows, school: st.school || {} };
  }

  function getMonthlySummaryKpi(monthYm) {
    var d = computeStaffMonthlyRows(monthYm);
    var avgPct = d.rows.length ? Math.round(d.rows.reduce(function (a, b) { return a + b.pct; }, 0) / d.rows.length) : 0;
    var totalHadir = d.rows.reduce(function (a, b) { return a + b.hadir; }, 0);
    var totalDl = d.rows.reduce(function (a, b) { return a + b.dl; }, 0);
    var totalIs = d.rows.reduce(function (a, b) { return a + b.izinSakit; }, 0);
    var totalTelat = d.rows.reduce(function (a, b) { return a + b.telat; }, 0);
    return { ym: d.ym, staffCount: d.staffCount, activeDaysCount: d.activeDaysCount, avgPct: avgPct, totalHadir: totalHadir, totalDl: totalDl, totalIzinSakit: totalIs, totalTelat: totalTelat };
  }

  function printMonthlyStaffAttendancePdf(monthYm) {
    var store = S();
    if (!store || typeof store.openPrintReport !== "function") return;
    var data = computeStaffMonthlyRows(monthYm);
    var rowsHtml = data.rows.map(function (r) {
      return '<tr><td>' + r.no + '</td><td><strong>' + esc(r.name) + '</strong><br><small>NIP: ' + esc(r.nip) + '</small></td>' +
        '<td>' + esc(r.role) + '</td>' +
        '<td style="text-align:center;">' + r.hadir + '</td>' +
        '<td style="text-align:center;">' + r.lengkap + '</td>' +
        '<td style="text-align:center;color:' + (r.telat > 0 ? '#b45309' : '#0f172a') + ';">' + r.telat + '</td>' +
        '<td style="text-align:center;color:' + (r.pulangCepat > 0 ? '#b45309' : '#0f172a') + ';">' + r.pulangCepat + '</td>' +
        '<td style="text-align:center;">' + esc(r.durasiText) + '</td>' +
        '<td style="text-align:center;"><strong>' + r.pct + '%</strong></td></tr>';
    }).join("");

    var bodyHtml =
      '<p style="font-size:9pt;margin:0 0 8px;">Periode: <strong>' + esc(data.ym) + '</strong> &bull; Jam Acuan: <strong>' + esc(data.startHm) + ' – ' + esc(data.endHm) + '</strong> &bull; Hari Scan Tercatat: <strong>' + data.activeDaysCount + ' hari</strong> &bull; Total GTK: <strong>' + data.staffCount + '</strong></p>' +
      '<table class="rpt"><thead><tr><th>No</th><th>Nama GTK &amp; NIP</th><th>Peran</th><th>Hadir</th><th>D+P</th><th>Telat</th><th>Plg Cepat</th><th>Total Durasi</th><th>% Hadir</th></tr></thead><tbody>' +
      (rowsHtml || '<tr><td colspan="9" style="text-align:center;padding:12px;">Belum ada data GTK.</td></tr>') +
      '</tbody></table>';

    store.openPrintReport({
      title: "Rekap Bulanan Presensi QR Guru & GTK (" + data.ym + ")",
      docType: "REKAP PRESENSI GTK",
      landscape: true,
      qrPayload: "SIMSEKOLAH|PRESENSI_GTK:" + data.ym + "|GTK:" + data.staffCount + "|HARI:" + data.activeDaysCount + "|NPSN:" + (data.school.npsn || "-"),
      bodyHtml: bodyHtml
    });
  }

  function exportMonthlyStaffAttendanceXlsx(monthYm) {
    var data = computeStaffMonthlyRows(monthYm);
    var ensureXlsx = global.XLSX ? Promise.resolve(global.XLSX) : (typeof global.SELoadLibs === "function" ? global.SELoadLibs("xlsx").then(function () { return global.XLSX; }) : Promise.reject(new Error("Pustaka XLSX belum tersedia")));
    return ensureXlsx.then(function (XLSX) {
      var schName = data.school.schoolName || "Sekolah";
      var yr = new Date().getFullYear();
      var aoa = [
        ["REKAP BULANAN PRESENSI QR GURU & GTK — " + schName.toUpperCase()],
        ["Periode: " + data.ym + " | Jam Masuk Acuan: " + data.startHm + " | Jam Pulang Acuan: " + data.endHm + " | Hari Scan: " + data.activeDaysCount],
        [],
        ["No", "Nama GTK", "NIP", "Peran", "Hadir (Hari)", "Lengkap D+P", "Terlambat", "Pulang Cepat", "Total Menit", "Total Durasi", "% Hadir"]
      ];
      data.rows.forEach(function (r) {
        aoa.push([r.no, r.name, r.nip, r.role, r.hadir, r.lengkap, r.telat, r.pulangCepat, r.totalMin, r.durasiText, r.pct]);
      });
      var firstRow = 5;
      var lastRow = Math.max(firstRow, firstRow + data.rows.length - 1);
      var sumRowIdx = lastRow + 1;
      aoa.push(["", "TOTAL / RATA-RATA", "", "", { f: "SUM(E" + firstRow + ":E" + lastRow + ")" }, { f: "SUM(F" + firstRow + ":F" + lastRow + ")" }, { f: "SUM(G" + firstRow + ":G" + lastRow + ")" }, { f: "SUM(H" + firstRow + ":H" + lastRow + ")" }, { f: "SUM(I" + firstRow + ":I" + lastRow + ")" }, "", { f: "ROUND(AVERAGE(K" + firstRow + ":K" + lastRow + "),1)" }]);
      aoa.push([]);
      aoa.push(["SIM " + schName + " Pro by Ilyas Auliya Alqarany @" + yr]);

      var ws = XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = [{ wch: 5 }, { wch: 30 }, { wch: 22 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 11 }, { wch: 13 }, { wch: 12 }, { wch: 14 }, { wch: 10 }];
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Rekap GTK " + data.ym);
      XLSX.writeFile(wb, "Rekap_Presensi_GTK_" + data.ym + ".xlsx");
      toast("Excel Bulanan Diunduh", "Rekap Presensi GTK " + data.ym + " siap dibuka (rumus SUM & AVERAGE aktif).", "XLSX");
      return true;
    }).catch(function (err) {
      toast("Ekspor Excel Gagal", (err && err.message) || "Pustaka XLSX gagal dimuat.", "ERROR");
      return false;
    });
  }

  function openGatePosterPrint() {
    var store = S();
    var st = (store && store.getState()) || {};
    var sc = st.school || {};
    var schoolName = sc.schoolName || "SMP NEGERI 1 GONDANG";
    var startHm = sc.schoolStartHm || "07:00";
    var endHm = sc.schoolEndHm || "14:00";
    var yr = new Date().getFullYear();
    var cekUrl = getAppBaseUrl() + "cek.html";
    var qrSvg = (store && typeof store.buildRealQrSvg === "function") ? store.buildRealQrSvg(cekUrl, 190) : "";
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Poster QR Pos Gerbang — ' + esc(schoolName) + '</title>' +
      '<style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:"Plus Jakarta Sans",Arial,sans-serif;background:#e2e8f0;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.bar{position:sticky;top:0;display:flex;gap:8px;justify-content:space-between;align-items:center;padding:10px 16px;background:#0f172a;color:#fff;font-size:13px}' +
      '.bar button{border:1px solid #334155;background:#14b8a6;color:#042f2e;font-weight:800;padding:7px 14px;border-radius:8px;cursor:pointer}' +
      '.sheet{width:190mm;min-height:277mm;margin:14px auto;background:#fff;border:3px solid #0d6e66;border-radius:16px;padding:16mm 14mm;display:flex;flex-direction:column;justify-content:space-between;text-align:center;box-shadow:0 12px 32px rgba(15,23,42,.18)}' +
      '.hdr{border-bottom:4px double #0d6e66;padding-bottom:10px}.hdr small{font-size:11pt;font-weight:700;letter-spacing:.12em;color:#0284c7;text-transform:uppercase}.hdr h1{margin:4px 0 0;font-size:24pt;color:#0d6e66;letter-spacing:.02em}' +
      '.hero-tag{display:inline-block;margin:12px auto 0;padding:7px 20px;border-radius:999px;background:#0d6e66;color:#fff;font-size:12pt;font-weight:800;letter-spacing:.06em;text-transform:uppercase}' +
      '.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}' +
      '.step{border:2px solid #cbd5e1;border-radius:14px;padding:14px 10px;background:#f8fafc}.num{width:34px;height:34px;margin:0 auto 8px;border-radius:999px;background:#0d6e66;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14pt}' +
      '.step b{display:block;font-size:11.5pt;margin-bottom:4px}.step span{font-size:9.5pt;color:#475569;line-height:1.35}' +
      '.qr-box{margin:6px auto;padding:14px 20px;border:2px dashed #0d6e66;border-radius:16px;background:#fff;display:inline-flex;flex-direction:column;align-items:center;gap:8px}' +
      '.info-bar{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}.info-pill{border-radius:12px;background:#f0fdfa;border:1.5px solid #99f6e4;padding:10px;font-size:11pt}.info-pill strong{display:block;font-size:16pt;color:#0d6e66}' +
      '.foot{border-top:1px solid #cbd5e1;padding-top:8px;font-size:8.5pt;color:#475569;display:flex;justify-content:space-between}' +
      '@media print{body{background:#fff}.bar{display:none}.sheet{margin:0;box-shadow:none;width:100%;min-height:275mm}}</style></head><body>' +
      '<div class="bar"><span>Poster QR Pos Gerbang &amp; Ruang Guru (Ukuran A4 / Bisa Skala A3)</span><button onclick="window.print()">Cetak / Simpan PDF Poster</button></div>' +
      '<div class="sheet">' +
        '<div><div class="hdr"><small>POS ABSENSI DIGITAL &bull; WAJAH &amp; QR CODE</small><h1>' + esc(schoolName) + '</h1></div>' +
        '<div class="hero-tag">Panduan Absensi Siswa &amp; Guru / GTK</div></div>' +
        '<div class="steps">' +
          '<div class="step"><div class="num">1</div><b>Arahkan QR / Wajah</b><span>Tunjukkan QR Kartu Pelajar (<em>Nama | Kelas</em>) atau Kartu GTK (<em>Nama | NIP</em>) ke kamera pos gerbang.</span></div>' +
          '<div class="step"><div class="num">2</div><b>Tunggu Bunyi Chime</b><span>Nama lengkap &amp; status kehadiran otomatis tampil di layar (Guru: scan ke-1 <em>Datang</em>, scan ke-2 <em>Pulang</em>).</span></div>' +
          '<div class="step"><div class="num">3</div><b>Selesai &amp; Tersimpan</b><span>Kehadiran langsung tercatat aman ke buku absensi &amp; Cloud sekolah secara otomatis.</span></div>' +
        '</div>' +
        '<div><div class="qr-box">' + qrSvg + '<strong style="font-size:11pt;color:#0d6e66;">Pindai untuk Cek Keaslian Kartu &amp; Dokumen (cek.html)</strong><small style="font-size:8.5pt;color:#475569;">' + esc(cekUrl) + '</small></div></div>' +
        '<div class="info-bar">' +
          '<div class="info-pill">Jam Masuk Sekolah<strong>' + esc(startHm) + ' WIB</strong></div>' +
          '<div class="info-pill">Jam Pulang Acuan GTK<strong>' + esc(endHm) + ' WIB</strong></div>' +
        '</div>' +
        '<div class="foot"><span>SIM ' + esc(schoolName) + ' Pro by Ilyas Auliya Alqarany @' + yr + '</span><span>NPSN: ' + esc(sc.npsn || "-") + ' • ' + esc(sc.schoolCity || "Resmi") + '</span></div>' +
      '</div></body></html>';
    var win = window.open("", "_blank", "width=920,height=920");
    if (!win) { toast("Popup Diblokir", "Izinkan popup browser untuk membuka Poster Gerbang.", "INFO"); return false; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  function openStickerQrPrint(students, titleSuffix) {
    var store = S();
    var st = (store && store.getState()) || {};
    var sc = st.school || {};
    var list = Array.isArray(students) ? students : [];
    if (!list.length) { toast("Data Kosong", "Tidak ada siswa untuk dicetak sebagai stiker QR.", "INFO"); return false; }
    var schoolName = sc.schoolName || "SIM Sekolah Pro";
    var yr = new Date().getFullYear();
    var cards = list.map(function (stu) {
      var payload = (store && typeof store.buildStudentQrPayload === "function")
        ? store.buildStudentQrPayload(stu)
        : (String(stu.name || "-") + " | " + String(stu.className || "-"));
      var svg = (store && typeof store.buildRealQrSvg === "function") ? store.buildRealQrSvg(payload, 72) : "";
      return '<div class="stk">' +
        '<div class="stk-qr">' + svg + '</div>' +
        '<div class="stk-info"><strong>' + esc(stu.name || "-") + '</strong><span>Kelas: ' + esc(stu.className || "-") + '</span><small>' + esc(schoolName) + '</small></div>' +
      '</div>';
    });
    var perPage = 24;
    var sheets = [];
    for (var i = 0; i < cards.length; i += perPage) {
      sheets.push('<section class="sheet"><div class="shead"><span>STIKER QR TEMPELAN (3&times;8 = 24/Hal) &bull; ' + esc(schoolName) + (titleSuffix ? ' (' + esc(titleSuffix) + ')' : '') + '</span><span>Hal ' + (sheets.length + 1) + '</span></div><div class="grid">' + cards.slice(i, i + perPage).join("") + '</div><div class="sfoot">SIM ' + esc(schoolName) + ' Pro by Ilyas Auliya Alqarany @' + yr + '</div></section>');
    }
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Stiker QR Tempelan 3x8 — ' + esc(schoolName) + '</title>' +
      '<style>@page{size:A4 portrait;margin:6mm}*{box-sizing:border-box}body{margin:0;font-family:"Plus Jakarta Sans",Arial,sans-serif;background:#e2e8f0;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.bar{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:9px 14px;background:#0f172a;color:#fff;font-size:12.5px}.bar button{background:#14b8a6;color:#042f2e;border:none;border-radius:7px;padding:6px 12px;font-weight:800;cursor:pointer}' +
      '.sheet{width:198mm;height:284mm;margin:10px auto;background:#fff;padding:4mm;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always;box-shadow:0 8px 24px rgba(15,23,42,.15)}' +
      '.sheet:last-child{page-break-after:auto}.shead,.sfoot{font-size:6.5pt;color:#475569;display:flex;justify-content:space-between;padding:1mm 0}' +
      '.grid{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(8,31mm);gap:2mm;flex:1;align-content:start}' +
      '.stk{border:0.25mm dashed #94a3b8;border-radius:2mm;background:#fff;display:flex;align-items:center;gap:2.5mm;padding:2mm;overflow:hidden}' +
      '.stk-qr{flex-shrink:0;background:#fff}.stk-qr svg{width:22mm;height:22mm;display:block;shape-rendering:crispEdges;image-rendering:pixelated}' +
      '.stk-info{min-width:0;display:flex;flex-direction:column;gap:0.8mm}.stk-info strong{font-size:7.6pt;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.stk-info span{font-size:7pt;font-weight:800;color:#0d6e66}.stk-info small{font-size:5.4pt;color:#64748b}' +
      '@media print{body{background:#fff}.bar{display:none}.sheet{margin:0;box-shadow:none}}</style></head><body>' +
      '<div class="bar"><span>' + list.length + ' Stiker QR (3&times;8 = 24/Hal A4) &bull; Isi: Nama Lengkap | Kelas</span><button onclick="window.print()">Cetak / PDF (Skala 100%)</button></div>' +
      sheets.join("") + '</body></html>';
    var win = window.open("", "_blank", "width=960,height=860");
    if (!win) { toast("Popup Diblokir", "Izinkan popup browser untuk mencetak Stiker QR.", "INFO"); return false; }
    win.document.open(); win.document.write(html); win.document.close();
    return true;
  }

  function openStaffStickerQrPrint(staffList) {
    var store = S();
    var st = (store && store.getState()) || {};
    var sc = st.school || {};
    var list = Array.isArray(staffList) ? staffList : [];
    if (!list.length) { toast("Data Kosong", "Tidak ada GTK untuk dicetak sebagai stiker QR.", "INFO"); return false; }
    var schoolName = sc.schoolName || "SIM Sekolah Pro";
    var yr = new Date().getFullYear();
    var cards = list.map(function (g) {
      var payload = (store && typeof store.buildStaffQrPayload === "function")
        ? store.buildStaffQrPayload(g)
        : (String(g.name || "-") + " | " + String(g.nip || g.role || "GTK"));
      var svg = (store && typeof store.buildRealQrSvg === "function") ? store.buildRealQrSvg(payload, 72) : "";
      var sub = g.nip ? ("NIP: " + g.nip) : (g.role || "GTK");
      return '<div class="stk">' +
        '<div class="stk-qr">' + svg + '</div>' +
        '<div class="stk-info"><strong>' + esc(g.name || "-") + '</strong><span>' + esc(sub) + '</span><small>' + esc(schoolName) + '</small></div>' +
      '</div>';
    });
    var perPage = 24;
    var sheets = [];
    for (var i = 0; i < cards.length; i += perPage) {
      sheets.push('<section class="sheet"><div class="shead"><span>STIKER QR GTK / GURU (3&times;8 = 24/Hal) &bull; ' + esc(schoolName) + '</span><span>Hal ' + (sheets.length + 1) + '</span></div><div class="grid">' + cards.slice(i, i + perPage).join("") + '</div><div class="sfoot">SIM ' + esc(schoolName) + ' Pro by Ilyas Auliya Alqarany @' + yr + '</div></section>');
    }
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Stiker QR GTK 3x8 — ' + esc(schoolName) + '</title>' +
      '<style>@page{size:A4 portrait;margin:6mm}*{box-sizing:border-box}body{margin:0;font-family:"Plus Jakarta Sans",Arial,sans-serif;background:#e2e8f0;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.bar{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:9px 14px;background:#0f172a;color:#fff;font-size:12.5px}.bar button{background:#14b8a6;color:#042f2e;border:none;border-radius:7px;padding:6px 12px;font-weight:800;cursor:pointer}' +
      '.sheet{width:198mm;height:284mm;margin:10px auto;background:#fff;padding:4mm;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always;box-shadow:0 8px 24px rgba(15,23,42,.15)}' +
      '.sheet:last-child{page-break-after:auto}.shead,.sfoot{font-size:6.5pt;color:#475569;display:flex;justify-content:space-between;padding:1mm 0}' +
      '.grid{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(8,31mm);gap:2mm;flex:1;align-content:start}' +
      '.stk{border:0.25mm dashed #94a3b8;border-radius:2mm;background:#fff;display:flex;align-items:center;gap:2.5mm;padding:2mm;overflow:hidden}' +
      '.stk-qr{flex-shrink:0;background:#fff}.stk-qr svg{width:22mm;height:22mm;display:block;shape-rendering:crispEdges;image-rendering:pixelated}' +
      '.stk-info{min-width:0;display:flex;flex-direction:column;gap:0.8mm}.stk-info strong{font-size:7.6pt;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.stk-info span{font-size:6.3pt;font-weight:800;color:#0d6e66;word-break:break-all}.stk-info small{font-size:5.4pt;color:#64748b}' +
      '@media print{body{background:#fff}.bar{display:none}.sheet{margin:0;box-shadow:none}}</style></head><body>' +
      '<div class="bar"><span>' + list.length + ' Stiker QR GTK (3&times;8 = 24/Hal A4) &bull; Isi: Nama Lengkap | NIP/Jabatan</span><button onclick="window.print()">Cetak / PDF (Skala 100%)</button></div>' +
      sheets.join("") + '</body></html>';
    var win = window.open("", "_blank", "width=960,height=860");
    if (!win) { toast("Popup Diblokir", "Izinkan popup browser untuk mencetak Stiker QR GTK.", "INFO"); return false; }
    win.document.open(); win.document.write(html); win.document.close();
    return true;
  }

  function openStaffEditModal(staff, dIso, cur, onSaved) {
    var store = S();
    if (!store || !staff) return;
    var old = document.getElementById("saEditModal");
    if (old) old.remove();
    var initSt = String((cur && cur.status) || "HADIR").toUpperCase();
    var initIn = (cur && cur.checkInTime) ? String(cur.checkInTime).slice(0, 5) : "06:45";
    var initOut = (cur && cur.checkOutTime) ? String(cur.checkOutTime).slice(0, 5) : "";
    var initNote = (cur && cur.note) || "";
    var back = document.createElement("div");
    back.id = "saEditModal";
    back.className = "install-modal-backdrop is-open ux-modal-backdrop";
    back.style.zIndex = "1300";
    back.setAttribute("role", "dialog");
    back.setAttribute("aria-modal", "true");
    back.innerHTML =
      '<div class="install-modal ux-modal-card" style="max-width:440px;">' +
      '<div class="install-modal-head"><div><h3 style="margin:0;">Koreksi Presensi GTK</h3><p style="margin:2px 0 0;font-size:0.78rem;color:var(--text-muted);">' + esc(staff.name) + ' &bull; ' + esc(dIso) + '</p></div><button type="button" class="wa-close-btn" data-se-close="1">&times;</button></div>' +
      '<form id="saEditForm" class="ux-modal-body" style="gap:10px;">' +
        '<div class="school-form-field"><label for="saEditStatus">Status Kehadiran</label>' +
          '<select id="saEditStatus" class="select">' +
            '<option value="HADIR"' + (initSt === "HADIR" ? " selected" : "") + '>HADIR (Datang / Pulang)</option>' +
            '<option value="DL"' + (initSt === "DL" ? " selected" : "") + '>DL (Dinas Luar)</option>' +
            '<option value="IZIN"' + (initSt === "IZIN" ? " selected" : "") + '>IZIN</option>' +
            '<option value="SAKIT"' + (initSt === "SAKIT" ? " selected" : "") + '>SAKIT</option>' +
          '</select></div>' +
        '<div id="saEditTimesRow" style="display:' + (initSt === "HADIR" ? "grid" : "none") + ';grid-template-columns:1fr 1fr;gap:8px;">' +
          '<div class="school-form-field"><label for="saEditIn">Jam Datang</label><input id="saEditIn" type="time" class="input" value="' + esc(initIn) + '" /></div>' +
          '<div class="school-form-field"><label for="saEditOut">Jam Pulang</label><input id="saEditOut" type="time" class="input" value="' + esc(initOut) + '" /></div>' +
        '</div>' +
        '<div class="school-form-field"><label for="saEditNote">Catatan / Keterangan</label><input id="saEditNote" type="text" class="input" maxlength="120" value="' + esc(initNote) + '" placeholder="Mis. Dinas Luar di Dinas Pendidikan / Koreksi lupa scan" /></div>' +
        '<div class="ux-modal-foot" style="padding-top:8px;">' +
          '<button type="button" class="btn-outline btn-sm" data-se-close="1">Batal</button>' +
          '<button type="submit" class="btn-primary btn-sm">Simpan Perubahan</button>' +
        '</div>' +
      '</form></div>';
    var close = function () { document.removeEventListener("keydown", onEsc); if (back.parentNode) back.remove(); };
    var onEsc = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onEsc);
    back.addEventListener("click", function (e) { if (e.target === back || e.target.closest("[data-se-close]")) close(); });
    var stSel = back.querySelector("#saEditStatus");
    var timesRow = back.querySelector("#saEditTimesRow");
    if (stSel && timesRow) {
      stSel.addEventListener("change", function () {
        timesRow.style.display = stSel.value === "HADIR" ? "grid" : "none";
      });
    }
    back.querySelector("#saEditForm")?.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var stVal = (stSel && stSel.value) || "HADIR";
      var inV = stVal === "HADIR" ? ((back.querySelector("#saEditIn")?.value || "").trim()) : "";
      var outV = stVal === "HADIR" ? ((back.querySelector("#saEditOut")?.value || "").trim()) : "";
      var noteV = (back.querySelector("#saEditNote")?.value || "").trim();
      var normT = function (t) { return !t ? "" : (t.length === 5 ? t + ":00" : t); };
      store.mutate(function (sMut) {
        if (!Array.isArray(sMut.staffAttendance)) sMut.staffAttendance = [];
        sMut.staffAttendance = sMut.staffAttendance.filter(function (a) { return !(a && a.staffId === staff.id && a.date === dIso); });
        sMut.staffAttendance.unshift({
          id: (cur && cur.id) || store.uid("satt"),
          date: dIso,
          staffId: staff.id,
          name: staff.name,
          nip: staff.nip || "",
          role: staff.role || "Guru",
          method: "MANUAL",
          status: stVal,
          checkInTime: normT(inV),
          checkOutTime: normT(outV),
          note: noteV || (stVal === "HADIR" ? "Koreksi Manual" : stVal)
        });
      }, "Koreksi Presensi GTK (" + stVal + ")", staff.name + " • " + dIso);
      toast("Presensi GTK Diperbarui", staff.name + " (" + stVal + ") tersimpan.", "TERSIMPAN");
      close();
      if (typeof onSaved === "function") onSaved();
    });
    document.body.appendChild(back);
  }

  function buildStaffTrendSvg(staffLogs, totalStaff) {
    var months = [];
    var now = new Date();
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      var lbl = ym.slice(5) + "/" + String(ym).slice(2, 4);
      var cnt = (staffLogs || []).filter(function (a) { return a && String(a.date || "").indexOf(ym) === 0 && (a.checkInTime || a.status === "DL"); }).length;
      months.push({ ym: ym, lbl: lbl, cnt: cnt });
    }
    var maxV = Math.max(1, Math.max.apply(null, months.map(function (m) { return m.cnt; })));
    var bars = months.map(function (m, idx) {
      var h = Math.round((m.cnt / maxV) * 56);
      var x = 18 + idx * 62;
      var y = 66 - h;
      return '<g><rect x="' + x + '" y="' + y + '" width="36" height="' + Math.max(2, h) + '" rx="5" fill="#0d9488" opacity="' + (m.cnt ? '0.92' : '0.28') + '"/>' +
        '<text x="' + (x + 18) + '" y="' + (y - 4) + '" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">' + m.cnt + '</text>' +
        '<text x="' + (x + 18) + '" y="80" text-anchor="middle" font-size="9" fill="#64748b">' + m.lbl + '</text></g>';
    }).join("");
    return '<div class="sub-card" style="padding:8px 12px;"><div style="font-size:0.74rem;font-weight:800;margin-bottom:4px;">Tren Scan Hadir GTK (6 Bulan Terakhir • Total ' + (totalStaff || 0) + ' GTK)</div>' +
      '<svg viewBox="0 0 396 86" style="width:100%;max-height:92px;display:block;" aria-label="Grafik tren kehadiran GTK">' + bars + '</svg></div>';
  }

  function printStaffIndividualSlipPdf(staff, monthYm) {
    var store = S();
    if (!store || !staff || typeof store.openPrintReport !== "function") return;
    var st = store.getState() || {};
    var ym = /^\d{4}-\d{2}$/.test(String(monthYm || "")) ? monthYm : store.todayIso().slice(0, 7);
    var logs = (Array.isArray(st.staffAttendance) ? st.staffAttendance : [])
      .filter(function (a) { return a && a.staffId === staff.id && String(a.date || "").indexOf(ym) === 0; })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var totalSec = 0;
    logs.forEach(function (l) {
      if (l.status === "DL" || l.status === "IZIN" || l.status === "SAKIT") return;
      var s1 = hmToSec(l.checkInTime);
      var s2 = hmToSec(l.checkOutTime);
      if (s1 >= 0 && s2 > s1) totalSec += (s2 - s1);
    });
    var rowsHtml = logs.map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.date) + '</td><td style="text-align:center;">' + esc(l.checkInTime || "-") + '</td><td style="text-align:center;">' + esc(l.checkOutTime || "-") + '</td><td style="text-align:center;"><strong>' + esc(l.status || "HADIR") + '</strong></td><td>' + esc(l.note || l.method || "-") + '</td></tr>';
    }).join("");
    var bodyHtml =
      '<div style="font-size:9.5pt;margin-bottom:10px;line-height:1.5;">' +
        '<strong>Nama:</strong> ' + esc(staff.name || "-") + ' &nbsp;|&nbsp; <strong>NIP:</strong> ' + esc(staff.nip || "-") + '<br>' +
        '<strong>Peran / Jabatan:</strong> ' + esc(staff.role || "Guru") + ' &nbsp;|&nbsp; <strong>Periode:</strong> ' + esc(ym) + ' &nbsp;|&nbsp; <strong>Total Durasi:</strong> ' + esc(formatDurationMin(totalSec)) +
      '</div>' +
      '<table class="rpt"><thead><tr><th>No</th><th>Tanggal</th><th>Datang</th><th>Pulang</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>' +
      (rowsHtml || '<tr><td colspan="6" style="text-align:center;padding:12px;">Belum ada catatan presensi pada bulan ' + esc(ym) + '.</td></tr>') +
      '</tbody></table>';
    store.openPrintReport({
      title: "Slip Presensi Bulanan GTK — " + (staff.name || "-") + " (" + ym + ")",
      docType: "SLIP PRESENSI GTK",
      signerRole: staff.role || "Guru / GTK",
      qrPayload: (typeof store.buildStaffQrPayload === "function" ? store.buildStaffQrPayload(staff) : (staff.name + " | " + (staff.nip || staff.role || "GTK"))),
      bodyHtml: bodyHtml
    });
  }

  function printAllStaffSlipsPdf(monthYm) {
    var store = S();
    if (!store) return false;
    var st = store.getState() || {};
    var sc = st.school || {};
    var staffList = Array.isArray(st.staff) ? st.staff : [];
    if (!staffList.length) { toast("Data GTK Kosong", "Tambahkan data GTK terlebih dahulu.", "INFO"); return false; }
    var ym = /^\d{4}-\d{2}$/.test(String(monthYm || "")) ? monthYm : store.todayIso().slice(0, 7);
    var schoolName = sc.schoolName || "Sekolah";
    var yr = new Date().getFullYear();
    var pages = staffList.map(function (staff, sIdx) {
      var logs = (Array.isArray(st.staffAttendance) ? st.staffAttendance : [])
        .filter(function (a) { return a && a.staffId === staff.id && String(a.date || "").indexOf(ym) === 0; })
        .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
      var totalSec = 0;
      logs.forEach(function (l) {
        if (l.status === "DL" || l.status === "IZIN" || l.status === "SAKIT") return;
        var s1 = hmToSec(l.checkInTime);
        var s2 = hmToSec(l.checkOutTime);
        if (s1 >= 0 && s2 > s1) totalSec += (s2 - s1);
      });
      var rowsHtml = logs.map(function (l, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.date) + '</td><td style="text-align:center;">' + esc(l.checkInTime || "-") + '</td><td style="text-align:center;">' + esc(l.checkOutTime || "-") + '</td><td style="text-align:center;"><strong>' + esc(l.status || "HADIR") + '</strong></td><td>' + esc(l.note || l.method || "-") + '</td></tr>';
      }).join("");
      var qrPayload = typeof store.buildStaffQrPayload === "function" ? store.buildStaffQrPayload(staff) : (staff.name + " | " + (staff.nip || staff.role || "GTK"));
      var qrSvg = typeof store.buildRealQrSvg === "function" ? store.buildRealQrSvg(qrPayload, 64) : "";
      return '<section class="slip-page">' +
        '<div class="hdr"><h2>' + esc(schoolName) + '</h2><p>SLIP PRESENSI BULANAN GTK &bull; PERIODE ' + esc(ym) + ' (' + (sIdx + 1) + '/' + staffList.length + ')</p></div>' +
        '<div class="meta"><div><strong>Nama:</strong> ' + esc(staff.name || "-") + ' &nbsp;|&nbsp; <strong>NIP:</strong> ' + esc(staff.nip || "-") + '<br><strong>Jabatan:</strong> ' + esc(staff.role || "Guru") + ' &nbsp;|&nbsp; <strong>Total Durasi:</strong> ' + esc(formatDurationMin(totalSec)) + '</div><div class="qr">' + qrSvg + '</div></div>' +
        '<table><thead><tr><th>No</th><th>Tanggal</th><th>Datang</th><th>Pulang</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>' +
        (rowsHtml || '<tr><td colspan="6" style="text-align:center;padding:12px;">Belum ada catatan presensi pada bulan ' + esc(ym) + '.</td></tr>') +
        '</tbody></table>' +
        '<div class="sig"><div>Mengetahui,<br>Kepala ' + esc(schoolName) + '<br><br><br><strong><u>' + esc(sc.principalName || "Kepala Sekolah") + '</u></strong><br>NIP. ' + esc(sc.principalNip || "-") + '</div><div>' + esc(sc.schoolCity || "Kota") + ', ' + esc(store.todayIso()) + '<br>' + esc(staff.role || "Guru / GTK") + '<br><br><br><strong><u>' + esc(staff.name || "-") + '</u></strong><br>NIP. ' + esc(staff.nip || "-") + '</div></div>' +
        '<div class="foot"><span>SIM ' + esc(schoolName) + ' Pro by Ilyas Auliya Alqarany @' + yr + '</span><span>Slip ' + (sIdx + 1) + ' / ' + staffList.length + '</span></div>' +
      '</section>';
    });
    var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Slip Presensi Massal GTK (' + esc(ym) + ')</title>' +
      '<style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{margin:0;font-family:"Plus Jakarta Sans",Arial,sans-serif;background:#e2e8f0;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.bar{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:9px 14px;background:#0f172a;color:#fff;font-size:13px}.bar button{background:#14b8a6;color:#042f2e;border:none;border-radius:7px;padding:6px 12px;font-weight:800;cursor:pointer}' +
      '.slip-page{width:186mm;min-height:260mm;margin:12px auto;background:#fff;padding:12mm;page-break-after:always;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 8px 24px rgba(15,23,42,.15)}' +
      '.slip-page:last-child{page-break-after:auto}.hdr{text-align:center;border-bottom:3px double #0d6e66;padding-bottom:6px;margin-bottom:10px}.hdr h2{margin:0;color:#0d6e66;font-size:15pt}.hdr p{margin:3px 0 0;font-size:9pt;font-weight:700;color:#475569}' +
      '.meta{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:9.5pt;margin-bottom:10px;line-height:1.55}.qr svg{width:16mm;height:16mm;display:block;shape-rendering:crispEdges}' +
      'table{width:100%;border-collapse:collapse;font-size:8.6pt;margin-bottom:14px}th,td{border:1px solid #cbd5e1;padding:5px 7px}th{background:#f0fdfa;color:#0d6e66}' +
      '.sig{display:flex;justify-content:space-between;font-size:9pt;margin-top:auto;padding-top:16px}.foot{display:flex;justify-content:space-between;font-size:7.5pt;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;margin-top:14px}' +
      '@media print{body{background:#fff}.bar{display:none}.slip-page{margin:0;box-shadow:none;width:100%;min-height:270mm}}</style></head><body>' +
      '<div class="bar"><span>Slip Presensi Massal: ' + staffList.length + ' GTK • Bulan ' + esc(ym) + '</span><button onclick="window.print()">Cetak / Simpan PDF Semua Slip</button></div>' +
      pages.join("") + '</body></html>';
    var win = window.open("", "_blank", "width=960,height=860");
    if (!win) { toast("Popup Diblokir", "Izinkan popup browser untuk membuka Slip Massal GTK.", "INFO"); return false; }
    win.document.open(); win.document.write(html); win.document.close();
    return true;
  }

  function openStaffAttendanceRecapModal(dateOpt) {
    var store = S();
    if (!store) return;
    var dateIso = dateOpt || store.todayIso();
    var old = document.getElementById("staffAttRecapModal");
    if (old) old.remove();

    var render = function (dIso) {
      var st = store.getState() || {};
      var staffList = Array.isArray(st.staff) ? st.staff : [];
      var logs = (Array.isArray(st.staffAttendance) ? st.staffAttendance : []).filter(function (a) { return a && a.date === dIso; });
      var byId = {};
      logs.forEach(function (l) { byId[l.staffId] = l; });
      var datangCnt = logs.filter(function (l) { return l.checkInTime; }).length;
      var pulangCnt = logs.filter(function (l) { return l.checkOutTime; }).length;
      var belumCnt = Math.max(0, staffList.length - datangCnt);

      var rows = staffList.map(function (g) {
        var rec = byId[g.id];
        var stBadge = rec
          ? (rec.status === "DL" ? '<span class="badge badge-warn">DL</span>'
            : (rec.status === "IZIN" ? '<span class="badge" style="background:rgba(56,189,248,0.18);color:#0284c7;">IZIN</span>'
              : (rec.status === "SAKIT" ? '<span class="badge" style="background:rgba(244,63,94,0.15);color:#e11d48;">SAKIT</span>'
                : (rec.checkOutTime ? '<span class="badge badge-ok">Lengkap</span>' : '<span class="badge badge-warn">Datang</span>'))))
          : '<span class="badge" style="background:rgba(148,163,184,0.18);">Belum Scan</span>';
        return '<tr><td><strong>' + esc(g.name) + '</strong><br><small>NIP: ' + esc(g.nip || "-") + (rec && rec.note ? ' • ' + esc(rec.note) : '') + '</small></td>' +
          '<td>' + esc(g.role || "Guru") + '</td>' +
          '<td>' + esc(rec && rec.checkInTime ? rec.checkInTime : "-") + '</td>' +
          '<td>' + esc(rec && rec.checkOutTime ? rec.checkOutTime : "-") + '</td>' +
          '<td>' + stBadge + '</td>' +
          '<td><div style="display:flex;gap:4px;flex-wrap:wrap;"><button type="button" class="btn-outline btn-sm" data-sa-edit="' + esc(g.id) + '" title="Koreksi manual jam datang/pulang atau status DL/Izin/Sakit">Edit</button><button type="button" class="btn-outline btn-sm" data-sa-slip="' + esc(g.id) + '" title="Cetak Slip Presensi Bulanan PDF">Slip</button></div></td></tr>';
      }).join("");

      var back = document.getElementById("staffAttRecapModal");
      if (!back) {
        back = document.createElement("div");
        back.id = "staffAttRecapModal";
        back.className = "install-modal-backdrop is-open ux-modal-backdrop";
        back.setAttribute("role", "dialog");
        back.setAttribute("aria-modal", "true");
        document.body.appendChild(back);
      }
      back.innerHTML =
        '<div class="install-modal ux-modal-card">' +
        '<div class="install-modal-head"><div><h3 style="margin:0;">Presensi QR Guru / GTK (Datang &amp; Pulang)</h3><p style="margin:2px 0 0;font-size:0.78rem;color:var(--text-muted);">Scan ke-1 otomatis mencatat <strong>DATANG</strong>, scan ke-2 mencatat <strong>PULANG</strong>.</p></div><button type="button" class="wa-close-btn" data-sa-close="1">&times;</button></div>' +
        '<div class="ux-modal-body">' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<label style="display:inline-flex;align-items:center;gap:5px;font-size:0.78rem;font-weight:700;">Tanggal: <input id="saDateInp" type="date" class="input" style="width:148px;" value="' + esc(dIso) + '" /></label>' +
              '<label style="display:inline-flex;align-items:center;gap:5px;font-size:0.78rem;font-weight:700;">Bulan: <input id="saMonthInp" type="month" class="input" style="width:142px;" value="' + esc(String(dIso).slice(0, 7)) + '" /></label>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn-primary btn-sm" id="saOpenScanBtn">Kamera Scan QR</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saPrintMonthBtn">PDF Bulanan</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saSlipAllBtn">Slip Massal</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saXlsxMonthBtn">Excel Bulanan</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saPosterBtn">Poster Gerbang</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saWaAbsentBtn">WA Belum Scan</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saCsvBtn">CSV Harian</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="kpi-box"><div class="kpi-label">Sudah Datang</div><div class="kpi-val">' + datangCnt + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">Sudah Pulang</div><div class="kpi-val">' + pulangCnt + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">Belum Scan</div><div class="kpi-val">' + belumCnt + '</div></div>' +
          '</div>' +
          buildStaffTrendSvg(st.staffAttendance || [], staffList.length) +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama GTK &amp; NIP</th><th>Peran</th><th>Datang</th><th>Pulang</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:14px;">Belum ada data GTK. Tambahkan terlebih dahulu di menu GTK.</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="ux-modal-foot"><button type="button" class="btn-primary btn-sm" data-sa-close="1">Tutup</button></div>' +
        '</div>';

      var close = function () { document.removeEventListener("keydown", onEsc); if (back.parentNode) back.remove(); };
      var onEsc = function (e) { if (e.key === "Escape") close(); };
      document.removeEventListener("keydown", onEsc);
      document.addEventListener("keydown", onEsc);
      back.onclick = function (e) { if (e.target === back || e.target.closest("[data-sa-close]")) close(); };
      back.querySelector("#saDateInp")?.addEventListener("change", function (e) { render(e.target.value || store.todayIso()); });
      back.querySelector("#saPrintMonthBtn")?.addEventListener("click", function () {
        var mVal = (back.querySelector("#saMonthInp") && back.querySelector("#saMonthInp").value) || String(dIso).slice(0, 7);
        printMonthlyStaffAttendancePdf(mVal);
      });
      back.querySelector("#saSlipAllBtn")?.addEventListener("click", function () {
        var mVal = (back.querySelector("#saMonthInp") && back.querySelector("#saMonthInp").value) || String(dIso).slice(0, 7);
        printAllStaffSlipsPdf(mVal);
      });
      back.querySelector("#saXlsxMonthBtn")?.addEventListener("click", function () {
        var mVal = (back.querySelector("#saMonthInp") && back.querySelector("#saMonthInp").value) || String(dIso).slice(0, 7);
        exportMonthlyStaffAttendanceXlsx(mVal);
      });
      back.querySelector("#saPosterBtn")?.addEventListener("click", function () { openGatePosterPrint(); });
      back.querySelector("#saWaAbsentBtn")?.addEventListener("click", function () {
        var absent = staffList.filter(function (g) { return !byId[g.id]; });
        var sch = (st.school && st.school.schoolName) || "Sekolah";
        var msg = "*REKAP GTK BELUM SCAN QR (" + dIso + ")*\n" + sch + "\n" +
          (absent.length
            ? absent.map(function (g, i) { return (i + 1) + ". " + g.name + " (" + (g.role || "Guru") + ")"; }).join("\n") + "\n\nMohon konfirmasi kehadiran atau status DL/Izin/Sakit."
            : "Seluruh " + staffList.length + " GTK sudah tercatat hadir hari ini. ✓");
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msg).catch(function () {}); } catch (e) {}
        global.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
        toast("Pesan WA Disiapkan", absent.length + " GTK belum scan disalin & dibuka ke WhatsApp.", "WA");
      });
      back.querySelectorAll("[data-sa-edit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var sid = btn.getAttribute("data-sa-edit");
          var g = staffList.find(function (x) { return x.id === sid; });
          if (!g) return;
          openStaffEditModal(g, dIso, byId[sid] || null, function () { render(dIso); });
        });
      });
      back.querySelectorAll("[data-sa-slip]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var sid = btn.getAttribute("data-sa-slip");
          var g = staffList.find(function (x) { return x.id === sid; });
          var mVal = (back.querySelector("#saMonthInp") && back.querySelector("#saMonthInp").value) || String(dIso).slice(0, 7);
          if (g) printStaffIndividualSlipPdf(g, mVal);
        });
      });
      back.querySelector("#saOpenScanBtn")?.addEventListener("click", function () {
        close();
        if (global.SimGateScanner && typeof global.SimGateScanner.openGateModal === "function") {
          global.SimGateScanner.openGateModal({ mode: "qr", dateIso: dIso });
        }
      });
      back.querySelector("#saCsvBtn")?.addEventListener("click", function () {
        var csvRows = staffList.map(function (g) {
          var rec = byId[g.id];
          return [dIso, g.name || "", g.nip || "", g.role || "", rec && rec.checkInTime ? rec.checkInTime : "", rec && rec.checkOutTime ? rec.checkOutTime : "", rec ? (rec.checkOutTime ? "Lengkap" : "Datang") : "Belum Scan"];
        });
        if (typeof store.exportCsv === "function") {
          store.exportCsv("presensi_gtk_" + dIso + ".csv", ["Tanggal", "Nama", "NIP", "Peran", "Datang", "Pulang", "Status"], csvRows);
        }
      });
    };
    render(dateIso);
  }

  global.SimQrAddons = {
    renderQrPngDataUrl: renderQrPngDataUrl,
    downloadQrPngHd: downloadQrPngHd,
    downloadBulkQrZip: downloadBulkQrZip,
    downloadClassStudentsQrZip: downloadClassStudentsQrZip,
    downloadStaffQrZip: downloadStaffQrZip,
    buildQrWaShareUrl: buildQrWaShareUrl,
    shareQrViaWa: shareQrViaWa,
    findDuplicateStudentsInClass: findDuplicateStudentsInClass,
    openDuplicateNamesModal: openDuplicateNamesModal,
    printMonthlyStaffAttendancePdf: printMonthlyStaffAttendancePdf,
    printStaffIndividualSlipPdf: printStaffIndividualSlipPdf,
    printAllStaffSlipsPdf: printAllStaffSlipsPdf,
    exportMonthlyStaffAttendanceXlsx: exportMonthlyStaffAttendanceXlsx,
    getMonthlySummaryKpi: getMonthlySummaryKpi,
    openGatePosterPrint: openGatePosterPrint,
    openStickerQrPrint: openStickerQrPrint,
    openStaffStickerQrPrint: openStaffStickerQrPrint,
    openStaffEditModal: openStaffEditModal,
    openStaffAttendanceRecapModal: openStaffAttendanceRecapModal
  };
})(window);
