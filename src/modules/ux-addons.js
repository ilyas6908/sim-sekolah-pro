/* ============================================================================
 * SIM Sekolah Pro — UX Addons (Mode Ringkas Harian, Checklist Semester Baru & Validasi Pra-Cetak)
 * Modular, ringan, bebas ketergantungan eksternal, adaptif Dark/Light & Mobile-First.
 * ============================================================================ */
(function (global) {
  "use strict";

  var SIMPLE_KEY = "sim_ux_simple_mode_v1";

  var SIMPLE_TABS_BY_ROLE = {
    GURU: ["rpp", "attendance", "gradebook", "habits_wali", "guide"],
    ADMIN: ["rpp", "students", "waka", "governance", "guide"],
    KEPALA_SEKOLAH: ["governance", "rpp", "waka", "guide"],
    TAS: ["students", "tu_ops", "attendance", "guide"],
    SISWA_ORTU: ["governance", "guide"]
  };

  function S() { return global.SimStore; }
  function esc(v) {
    if (S() && typeof S().esc === "function") return S().esc(v);
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(title, msg, tag) {
    if (global.SimUI && typeof global.SimUI.toast === "function") {
      global.SimUI.toast(title, msg, tag || "UX");
    }
  }
  function openWs(ws, sub) {
    if (typeof global.SimOpenWorkspace === "function") {
      global.SimOpenWorkspace(ws, sub || null, true);
    }
  }

  // -------------------------------------------------------------------------
  // 1. MODE RINGKAS HARIAN (FOKUS GURU / TU / ADMIN)
  // -------------------------------------------------------------------------
  function isSimpleMode() {
    try { return localStorage.getItem(SIMPLE_KEY) === "1"; } catch (e) { return false; }
  }

  function setSimpleMode(on) {
    try { localStorage.setItem(SIMPLE_KEY, on ? "1" : "0"); } catch (e) {}
    try { document.documentElement.classList.toggle("is-simple-mode", !!on); } catch (e) {}
    syncSimpleButtons();
    if (typeof global.SimRenderWorkspace === "function") {
      global.SimRenderWorkspace();
    }
    toast(
      on ? "Mode Ringkas Aktif" : "Mode Lengkap Aktif",
      on ? "Menampilkan 4–5 menu inti harian agar layar lebih fokus & lega." : "Seluruh modul & tab workspace kembali ditampilkan penuh.",
      on ? "RINGKAS" : "LENGKAP"
    );
  }

  function toggleSimpleMode() {
    setSimpleMode(!isSimpleMode());
  }

  function syncSimpleButtons() {
    var on = isSimpleMode();
    var btn = document.getElementById("wsSimpleModeBtn");
    if (btn) {
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = on ? "Mode Ringkas: ON" : "Mode Ringkas";
    }
    var ovBtn = document.getElementById("overflowSimpleModeBtn");
    if (ovBtn) {
      ovBtn.textContent = on ? "Mode Ringkas Harian: Aktif" : "Mode Ringkas Harian: Nonaktif";
    }
  }

  function filterTabsForSimpleMode(visibleTabs, role) {
    if (!isSimpleMode() || !Array.isArray(visibleTabs) || visibleTabs.length <= 5) return visibleTabs;
    var allow = SIMPLE_TABS_BY_ROLE[role] || SIMPLE_TABS_BY_ROLE.GURU;
    var filtered = visibleTabs.filter(function (t) { return allow.indexOf(t.id) >= 0; });
    return filtered.length ? filtered : visibleTabs;
  }

  function renderSimpleFocusStrip(role) {
    var host = document.getElementById("wsSimpleFocusStrip");
    if (!host) return;
    if (!isSimpleMode()) {
      host.style.display = "none";
      host.innerHTML = "";
      return;
    }
    var actions = role === "TAS"
      ? [
          { lbl: "Surat & Disposisi", sub: "10 Template Resmi", ws: "tu_ops", tab: "surat" },
          { lbl: "Buku Induk Siswa", sub: "Data & Kartu QR", ws: "students", tab: "main" },
          { lbl: "Kas BOS & BKU", sub: "Kuitansi Terbilang", ws: "tu_ops", tab: "bos" },
          { lbl: "Checklist Semester", sub: "Kesiapan Sekolah", fn: "semester" }
        ]
      : (role === "KEPALA_SEKOLAH"
        ? [
            { lbl: "Meja Pengesahan", sub: "Tanda Tangan QR", ws: "governance", tab: "otoritas" },
            { lbl: "Dasbor Eksekutif", sub: "Skor 8 SNP", ws: "governance", tab: "exec" },
            { lbl: "Supervisi Perangkat", sub: "RPP & Modul DL", ws: "rpp", tab: "koleksi" },
            { lbl: "Validasi Pra-Cetak", sub: "Cek Data Bolong", fn: "preprint" }
          ]
        : (role === "SISWA_ORTU"
          ? [
              { lbl: "Portal Siswa & Ortu", sub: "Nilai & Presensi", ws: "governance", tab: "ortu" },
              { lbl: "Pengumuman Sekolah", sub: "Info & Agenda", ws: "governance", tab: "pengumuman" },
              { lbl: "Petunjuk Siswa", sub: "Panduan Lengkap", ws: "guide", tab: "main" }
            ]
          : [
              { lbl: "Isi Jurnal Mengajar", sub: "SKP & Absen H/S/I/A", ws: "habits_wali", tab: "jurnal" },
              { lbl: "Presensi Gerbang", sub: "QR & Wajah Pagi", ws: "attendance", tab: "daily" },
              { lbl: "Buku Nilai KKTP", sub: "Rekap & Katrol", ws: "gradebook", tab: "rekap" },
              { lbl: "Perangkat Ajar", sub: "RPP+, Promes & DL", ws: "rpp", tab: "editor" },
              { lbl: "Validasi Pra-Cetak", sub: "Audit Rapor/Supervisi", fn: "preprint" }
            ]));

    host.style.display = "flex";
    host.innerHTML =
      '<div class="ux-focus-head"><strong>Fokus Harian (' + esc(S() && S().roleDisplayLabel ? S().roleDisplayLabel(role) : role) + ')</strong>' +
      '<button type="button" class="ux-focus-exit" id="uxExitSimpleBtn">Tampilkan Semua Modul</button></div>' +
      '<div class="ux-focus-pills">' +
      actions.map(function (a, i) {
        return '<button type="button" class="ux-focus-pill" data-ux-act="' + i + '"><strong>' + esc(a.lbl) + '</strong><span>' + esc(a.sub) + '</span></button>';
      }).join("") +
      '</div>';

    host.querySelector("#uxExitSimpleBtn")?.addEventListener("click", function () { setSimpleMode(false); });
    host.querySelectorAll("[data-ux-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = actions[Number(btn.getAttribute("data-ux-act"))];
        if (!a) return;
        if (a.fn === "semester") openSemesterChecklistModal();
        else if (a.fn === "preprint") openPrePrintValidationModal();
        else openWs(a.ws, a.tab);
      });
    });
  }

  // -------------------------------------------------------------------------
  // SHARED MODAL HELPER
  // -------------------------------------------------------------------------
  function showUxModal(id, title, subtitle, bodyHtml, footerHtml) {
    var old = document.getElementById(id);
    if (old) old.remove();
    var back = document.createElement("div");
    back.id = id;
    back.className = "install-modal-backdrop is-open ux-modal-backdrop";
    back.setAttribute("role", "dialog");
    back.setAttribute("aria-modal", "true");
    back.innerHTML =
      '<div class="install-modal ux-modal-card">' +
      '<div class="install-modal-head"><div><h3 style="margin:0;">' + esc(title) + '</h3>' +
      (subtitle ? '<p style="margin:3px 0 0;font-size:0.78rem;color:var(--text-muted);">' + esc(subtitle) + '</p>' : '') +
      '</div><button type="button" class="wa-close-btn" data-ux-close="1" aria-label="Tutup">&times;</button></div>' +
      '<div class="ux-modal-body">' + bodyHtml + '</div>' +
      '<div class="ux-modal-foot">' + (footerHtml || '<button type="button" class="btn-primary btn-sm" data-ux-close="1">Tutup</button>') + '</div>' +
      '</div>';

    var close = function () {
      document.removeEventListener("keydown", onEsc);
      if (back.parentNode) back.remove();
    };
    var onEsc = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onEsc);
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest("[data-ux-close]")) close();
    });
    document.body.appendChild(back);
    return { el: back, close: close };
  }

  function renderChecklistRows(items, onAction) {
    var doneCount = items.filter(function (it) { return it.done; }).length;
    var pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
    var tone = pct === 100 ? "is-ok" : (pct >= 60 ? "is-warn" : "is-bad");
    var html =
      '<div class="ux-progress-card">' +
      '<div class="ux-progress-top"><strong>Kesiapan Keseluruhan: ' + doneCount + ' / ' + items.length + ' Poin (' + pct + '%)</strong>' +
      '<span class="ux-status-pill ' + tone + '">' + (pct === 100 ? "Siap Penuh" : "Perlu Dilengkapi") + '</span></div>' +
      '<div class="ux-progress-track"><div class="ux-progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>' +
      '</div>' +
      '<div class="ux-check-list">' +
      items.map(function (it, idx) {
        var stCls = it.done ? "is-ok" : (it.warn ? "is-warn" : "is-bad");
        var stLbl = it.done ? "Selesai" : (it.warn ? "Perlu Cek" : "Belum");
        return '<div class="ux-check-row">' +
          '<div class="ux-check-main">' +
          '<div class="ux-check-head"><span class="ux-check-dot ' + stCls + '"></span><strong>' + esc(it.title) + '</strong>' +
          '<span class="ux-status-pill ' + stCls + '">' + stLbl + '</span></div>' +
          '<div class="ux-check-detail">' + esc(it.detail) + '</div>' +
          '</div>' +
          (it.btn ? '<button type="button" class="' + (it.done ? "btn-outline" : "btn-primary") + ' btn-sm" data-ux-row-btn="' + idx + '">' + esc(it.btn) + '</button>' : '') +
          '</div>';
      }).join("") +
      '</div>';
    return { html: html, doneCount: doneCount, pct: pct };
  }

  // -------------------------------------------------------------------------
  // 2. WIZARD CHECKLIST SIAP SEMESTER BARU
  // -------------------------------------------------------------------------
  function buildSemesterChecklistData() {
    var st = (S() && S().getState()) || {};
    var sch = st.school || {};
    var ags = Array.isArray(st.agendas) ? st.agendas : [];
    var ew = st.effectiveWeeks || {};
    var sched = Array.isArray(st.wakaSchedule) ? st.wakaSchedule : [];
    var kaldikCnt = ags.filter(function (a) {
      return a && (String(a.source || "").toLowerCase().indexOf("kaldik") >= 0 || String(a.id || "").indexOf("kaldik") >= 0 || /SKB|Kaldik|Libur Semester|Hari Raya|Isra|Nyepi|Idul/i.test(String(a.title || "") + " " + String(a.note || "")));
    }).length;
    var hasIdentity = !!(sch.schoolName && String(sch.schoolName).trim() && sch.npsn);
    var hasKaldik = kaldikCnt >= 5 || /kaldik/i.test(String(ew.source || ""));
    var hasEw = !!(ew.ganjil && ew.genap) || !!(ew.updatedAt) || !!ew.locked;
    var hasSched = sched.length > 0;
    var gasCfg = (global.UnifiedBridge && typeof global.UnifiedBridge.getSyncConfig === "function") ? global.UnifiedBridge.getSyncConfig() : {};
    var hasCloud = !!(gasCfg && gasCfg.gasUrl);

    return [
      {
        title: "1. Identitas Sekolah & Periode Aktif",
        detail: hasIdentity ? (sch.schoolName + " (NPSN " + sch.npsn + ") • " + (sch.semester || "Ganjil") + " " + (sch.academicYear || "2026/2027")) : "Lengkapi Nama Sekolah, NPSN, Kepala Sekolah & Tahun Pelajaran aktif.",
        done: hasIdentity,
        warn: !hasIdentity && !!sch.schoolName,
        btn: "Atur Identitas",
        run: function () { if (typeof global.SimOpenSchoolModal === "function") global.SimOpenSchoolModal(); else document.getElementById("openSchoolModalBtn")?.click(); }
      },
      {
        title: "2. Preset Kalender Pendidikan Jatim 2026/2027",
        detail: hasKaldik ? (kaldikCnt + " tanggal libur/agenda Kaldik tercatat (otomatis dilewati Absensi Gerbang).") : "Belum menerapkan 25 tanggal resmi Kaldik Jatim + SKB 3 Menteri.",
        done: hasKaldik,
        warn: kaldikCnt > 0 && !hasKaldik,
        btn: hasKaldik ? "Lihat Kalender" : "Terapkan Kaldik",
        run: function (closeModal, refresh) {
          if (!hasKaldik && S() && typeof S().applyKaldikJatimPreset === "function") {
            S().applyKaldikJatimPreset(sch.academicYear || "2026/2027", { overwrite: false });
            toast("Kaldik Jatim Diterapkan", "Master Minggu Efektif & tanggal libur berhasil ditambahkan.", "KALDIK");
            refresh();
            return false;
          }
          var el = document.getElementById("agenda");
          if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
      },
      {
        title: "3. Master Minggu Efektif Sekolah",
        detail: hasEw ? ("Status: " + (ew.locked ? "Terkunci Resmi" : "Tersedia (belum dikunci)") + (ew.updatedAt ? " • Update " + String(ew.updatedAt).slice(0, 10) : "")) : "Buka panel Promes / Minggu Efektif lalu atur & kunci agar semua mapel seragam.",
        done: !!ew.locked,
        warn: hasEw && !ew.locked,
        btn: "Buka Promes / ME",
        run: function () { openWs("rpp", "bin"); }
      },
      {
        title: "4. Jadwal Mengajar Waka & Distribusi Guru",
        detail: hasSched ? (sched.length + " sesi jadwal aktif terdistribusi ke ruang kerja guru.") : "Belum ada jadwal Waka. Impor aSc/CSV atau jalankan Auto-Solver anti-bentrok.",
        done: hasSched,
        btn: "Buka Jadwal Waka",
        run: function () { openWs("waka", "jadwal"); }
      },
      {
        title: "5. Sinkron Cloud GAS & Link Undangan Guru/TU",
        detail: hasCloud ? "URL Cloud GAS terhubung. Pastikan kirim pembaruan terbaru & bagikan link peran." : "Mode lokal aktif. Hubungkan Cloud GAS untuk sinkron multi-perangkat Guru/TU.",
        done: hasCloud,
        warn: !hasCloud,
        btn: "Buka Cloud GAS",
        run: function () { openWs("governance", "cloud"); }
      }
    ];
  }

  function openSemesterChecklistModal() {
    var refresh = function () {
      var items = buildSemesterChecklistData();
      var rendered = renderChecklistRows(items);
      var m = showUxModal(
        "uxSemesterChecklistModal",
        "Checklist Siap Semester Baru",
        "Panduan 5 langkah berurutan untuk menyiapkan awal semester secara cepat & seragam.",
        rendered.html,
        '<button type="button" class="btn-outline btn-sm" id="uxSemGoPeriod">Kelola Periode / TP</button>' +
        '<button type="button" class="btn-primary btn-sm" data-ux-close="1">Selesai</button>'
      );
      m.el.querySelector("#uxSemGoPeriod")?.addEventListener("click", function () {
        m.close();
        document.getElementById("wsPeriodManageBtn")?.click();
      });
      m.el.querySelectorAll("[data-ux-row-btn]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var it = items[Number(btn.getAttribute("data-ux-row-btn"))];
          if (!it || !it.run) return;
          var shouldClose = it.run(m.close, refresh);
          if (shouldClose !== false) m.close();
        });
      });
    };
    refresh();
  }

  // -------------------------------------------------------------------------
  // 3. PUSAT VALIDASI DATA PRA-CETAK (RAPOR / LEGER / SUPERVISI)
  // -------------------------------------------------------------------------
  function buildPrePrintValidationData() {
    var st = (S() && S().getState()) || {};
    var sch = st.school || {};
    var students = Array.isArray(st.students) ? st.students : [];
    var grades = Array.isArray(st.grades) ? st.grades : [];
    var docs = Array.isArray(st.documents) ? st.documents : [];
    var staff = Array.isArray(st.staff) ? st.staff : [];

    var signOk = !!(sch.schoolName && sch.principalName && sch.principalNip && sch.city);
    var missingSign = [];
    if (!sch.schoolName) missingSign.push("Nama Sekolah");
    if (!sch.principalName) missingSign.push("Nama Kepsek");
    if (!sch.principalNip) missingSign.push("NIP Kepsek");
    if (!sch.city) missingSign.push("Kota/Tempat TTD");

    var noWa = 0;
    var staleWa = 0;
    students.forEach(function (stu) {
      var phone = stu && (stu.parentWa || stu.wa || stu.phone || "");
      if (!phone || String(phone).replace(/\D/g, "").length < 9) {
        noWa++;
      } else if (S() && typeof S().getWaFreshnessInfo === "function") {
        var fi = S().getWaFreshnessInfo(phone, stu.waUpdatedAt || stu.contactUpdatedAt || "");
        if (fi && fi.needsConfirm) staleWa++;
      }
    });
    var waOk = students.length > 0 && noWa === 0 && staleWa === 0;

    var gradedIds = {};
    grades.forEach(function (g) {
      if (g && (g.studentId || g.nis || g.studentName)) {
        gradedIds[String(g.studentId || g.nis || g.studentName)] = true;
      }
    });
    var gradedCount = students.filter(function (stu) {
      return gradedIds[String(stu.id)] || gradedIds[String(stu.nis)] || gradedIds[String(stu.name)];
    }).length;
    var missingGrades = Math.max(0, students.length - gradedCount);
    var gradeOk = students.length > 0 && missingGrades === 0;

    var docsMissingMeta = docs.filter(function (d) { return d && (!d.subject || !d.title); }).length;
    var docsOk = docs.length > 0 && docsMissingMeta === 0;

    var apprKeys = ["sk_jtm", "jurnal", "supervisi", "leger", "snp8", "bos"];
    var signedCnt = 0;
    if (S() && typeof S().getApprovalStatus === "function") {
      apprKeys.forEach(function (k) {
        var r = S().getApprovalStatus(k);
        if (r && (r.approved || r.code || r.status === "SAH")) signedCnt++;
      });
    }
    var apprOk = signedCnt === apprKeys.length;
    var gtkNoWa = staff.filter(function (g) { return !g || String(g.wa || g.phone || "").replace(/\D/g, "").length < 9; }).length;

    var dupInfo = (global.SimQrAddons && typeof global.SimQrAddons.findDuplicateStudentsInClass === "function")
      ? global.SimQrAddons.findDuplicateStudentsInClass(students)
      : { count: 0, affectedCount: 0 };

    return [
      {
        title: "Keunikan Nama Siswa (QR Nama | Kelas)",
        detail: dupInfo.count === 0 ? "Tidak ada nama kembar dalam 1 kelas. Scan QR Nama | Kelas aman." : (dupInfo.count + " nama kembar (" + dupInfo.affectedCount + " siswa) terdeteksi dalam kelas yang sama."),
        done: dupInfo.count === 0,
        warn: dupInfo.count > 0,
        btn: "Lihat Detail",
        run: function () { if (global.SimQrAddons && typeof global.SimQrAddons.openDuplicateNamesModal === "function") global.SimQrAddons.openDuplicateNamesModal(); }
      },
      {
        title: "Identitas Kop & Tanda Tangan Pejabat",
        detail: signOk ? (sch.schoolName + " • Kepsek: " + sch.principalName + " • Tempat TTD: " + sch.city) : ("Belum lengkap: " + missingSign.join(", ") + "."),
        done: signOk,
        btn: "Atur Identitas",
        run: function () { if (typeof global.SimOpenSchoolModal === "function") global.SimOpenSchoolModal(); else document.getElementById("openSchoolModalBtn")?.click(); }
      },
      {
        title: "Kesiapan No. WA Aktif Siswa/Ortu",
        detail: students.length === 0 ? "Belum ada data siswa di Buku Induk." : (waOk ? ("Seluruh " + students.length + " siswa memiliki No. WA aktif & segar (<6 bln).") : (noWa + " belum isi WA • " + staleWa + " perlu konfirmasi ulang (>6 bln).")),
        done: waOk,
        warn: students.length > 0 && noWa === 0 && staleWa > 0,
        btn: "Buka Data Siswa",
        run: function () { openWs("students", "main"); }
      },
      {
        title: "Kelengkapan Nilai KKTP Siswa",
        detail: students.length === 0 ? "Belum ada data siswa untuk diperiksa." : (gradeOk ? ("Seluruh " + students.length + " siswa sudah memiliki catatan nilai.") : (gradedCount + " / " + students.length + " siswa bernilai (" + missingGrades + " siswa belum memiliki nilai).")),
        done: gradeOk,
        warn: gradedCount > 0 && missingGrades > 0,
        btn: "Buka Buku Nilai",
        run: function () { openWs("gradebook", "rekap"); }
      },
      {
        title: "Perangkat Ajar & Kontak GTK",
        detail: (docs.length + " dokumen perangkat (" + docsMissingMeta + " tanpa mapel/judul)") + " • " + (staff.length ? (gtkNoWa + " GTK belum isi WA") : "Belum ada data GTK"),
        done: docsOk && (staff.length > 0 && gtkNoWa === 0),
        warn: docs.length > 0 && docsMissingMeta === 0 && gtkNoWa > 0,
        btn: "Cek Perangkat",
        run: function () { openWs("rpp", "koleksi"); }
      },
      {
        title: "Pengesahan Digital Kepala Sekolah (|SAH:)",
        detail: signedCnt + " / " + apprKeys.length + " dokumen utama telah disahkan (SK JTM, Jurnal, Supervisi, Leger, 8 SNP, BOS).",
        done: apprOk,
        warn: signedCnt > 0 && !apprOk,
        btn: "Meja Pengesahan",
        run: function () { openWs("governance", "otoritas"); }
      }
    ];
  }

  function openPrePrintValidationModal() {
    var items = buildPrePrintValidationData();
    var rendered = renderChecklistRows(items);
    var m = showUxModal(
      "uxPrePrintModal",
      "Validasi Data Pra-Cetak (Rapor & Supervisi)",
      "Audit cepat otomatis untuk menemukan data yang masih bolong sebelum mencetak PDF massal.",
      rendered.html,
      '<button type="button" class="btn-outline btn-sm" id="uxPrePrintRecheck">Cek Ulang</button>' +
      '<button type="button" class="btn-primary btn-sm" data-ux-close="1">Tutup</button>'
    );
    m.el.querySelector("#uxPrePrintRecheck")?.addEventListener("click", function () {
      m.close();
      openPrePrintValidationModal();
    });
    m.el.querySelectorAll("[data-ux-row-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var it = items[Number(btn.getAttribute("data-ux-row-btn"))];
        if (!it || !it.run) return;
        m.close();
        it.run();
      });
    });
  }

  function init() {
    try { document.documentElement.classList.toggle("is-simple-mode", isSimpleMode()); } catch (e) {}
    syncSimpleButtons();
    document.getElementById("wsSimpleModeBtn")?.addEventListener("click", toggleSimpleMode);
    document.getElementById("overflowSimpleModeBtn")?.addEventListener("click", toggleSimpleMode);
    document.getElementById("wsSemesterChecklistBtn")?.addEventListener("click", openSemesterChecklistModal);
    document.getElementById("wsPrePrintCheckBtn")?.addEventListener("click", openPrePrintValidationModal);
    document.getElementById("overflowSemesterBtn")?.addEventListener("click", openSemesterChecklistModal);
    document.getElementById("overflowPrePrintBtn")?.addEventListener("click", openPrePrintValidationModal);
  }

  global.SimUxAddons = {
    isSimpleMode: isSimpleMode,
    setSimpleMode: setSimpleMode,
    toggleSimpleMode: toggleSimpleMode,
    syncSimpleButtons: syncSimpleButtons,
    filterTabsForSimpleMode: filterTabsForSimpleMode,
    renderSimpleFocusStrip: renderSimpleFocusStrip,
    openSemesterChecklistModal: openSemesterChecklistModal,
    openPrePrintValidationModal: openPrePrintValidationModal,
    init: init
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
