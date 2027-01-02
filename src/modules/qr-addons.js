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

  function printMonthlyStaffAttendancePdf(monthYm) {
    var store = S();
    if (!store || typeof store.openPrintReport !== "function") return;
    var st = store.getState() || {};
    var ym = /^\d{4}-\d{2}$/.test(String(monthYm || "")) ? monthYm : store.todayIso().slice(0, 7);
    var staffList = Array.isArray(st.staff) ? st.staff : [];
    var monthLogs = (Array.isArray(st.staffAttendance) ? st.staffAttendance : []).filter(function (a) {
      return a && String(a.date || "").indexOf(ym) === 0;
    });
    var activeDaysSet = {};
    monthLogs.forEach(function (l) { if (l.date) activeDaysSet[l.date] = true; });
    var activeDays = Math.max(1, Object.keys(activeDaysSet).length);

    var rowsHtml = staffList.map(function (g, idx) {
      var mine = monthLogs.filter(function (l) { return l.staffId === g.id; });
      var hadir = mine.filter(function (l) { return l.checkInTime; }).length;
      var lengkap = mine.filter(function (l) { return l.checkInTime && l.checkOutTime; }).length;
      var totalSec = 0;
      mine.forEach(function (l) {
        var s1 = hmToSec(l.checkInTime);
        var s2 = hmToSec(l.checkOutTime);
        if (s1 >= 0 && s2 > s1) totalSec += (s2 - s1);
      });
      var pct = Math.min(100, Math.round((hadir / activeDays) * 100));
      return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(g.name || "-") + '</strong><br><small>NIP: ' + esc(g.nip || "-") + '</small></td>' +
        '<td>' + esc(g.role || "Guru") + '</td>' +
        '<td style="text-align:center;">' + hadir + ' hari</td>' +
        '<td style="text-align:center;">' + lengkap + ' hari</td>' +
        '<td style="text-align:center;">' + esc(formatDurationMin(totalSec)) + '</td>' +
        '<td style="text-align:center;"><strong>' + pct + '%</strong></td></tr>';
    }).join("");

    var bodyHtml =
      '<p style="font-size:9pt;margin:0 0 8px;">Periode Rekap: <strong>' + esc(ym) + '</strong> &bull; Total Hari Scan Tercatat: <strong>' + Object.keys(activeDaysSet).length + ' hari</strong> &bull; Total GTK: <strong>' + staffList.length + ' orang</strong></p>' +
      '<table class="rpt"><thead><tr><th>No</th><th>Nama GTK &amp; NIP</th><th>Peran</th><th>Hadir (Datang)</th><th>Lengkap (D+P)</th><th>Total Durasi</th><th>% Hadir</th></tr></thead><tbody>' +
      (rowsHtml || '<tr><td colspan="7" style="text-align:center;padding:12px;">Belum ada data GTK.</td></tr>') +
      '</tbody></table>';

    store.openPrintReport({
      title: "Rekap Bulanan Presensi QR Guru & GTK (" + ym + ")",
      docType: "REKAP PRESENSI GTK",
      landscape: false,
      qrPayload: "SIMSEKOLAH|PRESENSI_GTK:" + ym + "|GTK:" + staffList.length + "|HARI:" + Object.keys(activeDaysSet).length + "|NPSN:" + ((st.school && st.school.npsn) || "-"),
      bodyHtml: bodyHtml
    });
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
          ? (rec.checkOutTime ? '<span class="badge badge-ok">Lengkap</span>' : '<span class="badge badge-warn">Datang</span>')
          : '<span class="badge" style="background:rgba(148,163,184,0.18);">Belum Scan</span>';
        return '<tr><td><strong>' + esc(g.name) + '</strong><br><small>NIP: ' + esc(g.nip || "-") + '</small></td>' +
          '<td>' + esc(g.role || "Guru") + '</td>' +
          '<td>' + esc(rec && rec.checkInTime ? rec.checkInTime : "-") + '</td>' +
          '<td>' + esc(rec && rec.checkOutTime ? rec.checkOutTime : "-") + '</td>' +
          '<td>' + stBadge + '</td></tr>';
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
              '<button type="button" class="btn-outline btn-sm" id="saPrintMonthBtn">Cetak Rekap Bulanan PDF</button>' +
              '<button type="button" class="btn-outline btn-sm" id="saCsvBtn">CSV Harian</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="kpi-box"><div class="kpi-label">Sudah Datang</div><div class="kpi-val">' + datangCnt + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">Sudah Pulang</div><div class="kpi-val">' + pulangCnt + '</div></div>' +
            '<div class="kpi-box"><div class="kpi-label">Belum Scan</div><div class="kpi-val">' + belumCnt + '</div></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama GTK &amp; NIP</th><th>Peran</th><th>Datang</th><th>Pulang</th><th>Status</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:14px;">Belum ada data GTK. Tambahkan terlebih dahulu di menu GTK.</td></tr>') +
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
    openStaffAttendanceRecapModal: openStaffAttendanceRecapModal
  };
})(window);
